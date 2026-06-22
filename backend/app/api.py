from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func, select
from sqlalchemy.orm import Session
import stripe

from app.core.config import get_settings
from app.db import get_db
from app.models import Generation, UploadedFile, User
from app.schemas import (
    CheckoutRequest,
    CheckoutResponse,
    GenerationRead,
    GenerationRequest,
    Token,
    UploadRead,
    UserCreate,
    UserLogin,
    UserRead,
)
from app.security import (
    create_access_token,
    get_current_user,
    hash_password,
    require_admin,
    verify_password,
)
from app.services.ai import generate_text
from app.services.billing import create_checkout_session

router = APIRouter(prefix="/api")


@router.post("/auth/register", response_model=Token)
def register(payload: UserCreate, db: Session = Depends(get_db)) -> Token:
    existing = db.scalar(select(User).where(func.lower(User.email) == payload.email.lower()))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user_count = db.scalar(select(func.count(User.id))) or 0
    user = User(
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        role="admin" if user_count == 0 else "user",
    )
    db.add(user)
    db.commit()
    return Token(access_token=create_access_token(user.email))


@router.post("/auth/login", response_model=Token)
def login(payload: UserLogin, db: Session = Depends(get_db)) -> Token:
    user = db.scalar(select(User).where(func.lower(User.email) == payload.email.lower()))
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    return Token(access_token=create_access_token(user.email))


@router.post("/auth/token", response_model=Token)
def token(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)) -> Token:
    user = db.scalar(select(User).where(func.lower(User.email) == form.username.lower()))
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    return Token(access_token=create_access_token(user.email))


@router.get("/auth/oauth/google/url")
def google_oauth_url() -> dict[str, str]:
    settings = get_settings()
    if not settings.google_client_id:
        return {"url": ""}
    url = (
        "https://accounts.google.com/o/oauth2/v2/auth"
        f"?client_id={settings.google_client_id}"
        f"&redirect_uri={settings.google_redirect_uri}"
        "&response_type=code&scope=openid%20email%20profile"
    )
    return {"url": url}


@router.get("/auth/oauth/google/callback")
def google_oauth_callback() -> dict[str, str]:
    return {"message": "Google OAuth callback scaffolded. Exchange code here and create a JWT."}


@router.get("/me", response_model=UserRead)
def me(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.post("/ai/generate", response_model=GenerationRead)
def ai_generate(
    payload: GenerationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Generation:
    output = generate_text(payload.prompt)
    generation = Generation(user_id=current_user.id, prompt=payload.prompt, output=output)
    db.add(generation)
    db.commit()
    db.refresh(generation)
    return generation


@router.get("/ai/generations", response_model=list[GenerationRead])
def generations(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[Generation]:
    return list(
        db.scalars(
            select(Generation)
            .where(Generation.user_id == current_user.id)
            .order_by(Generation.created_at.desc())
            .limit(20)
        )
    )


@router.post("/uploads", response_model=UploadRead)
async def upload_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UploadedFile:
    settings = get_settings()
    uploads_dir = Path(settings.uploads_dir)
    uploads_dir.mkdir(parents=True, exist_ok=True)
    suffix = Path(file.filename or "upload").suffix
    storage_name = f"{uuid4().hex}{suffix}"
    storage_path = uploads_dir / storage_name
    content = await file.read()
    storage_path.write_bytes(content)

    record = UploadedFile(
        user_id=current_user.id,
        filename=file.filename or storage_name,
        content_type=file.content_type or "application/octet-stream",
        storage_path=str(storage_path),
        size_bytes=len(content),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("/uploads", response_model=list[UploadRead])
def uploads(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[UploadedFile]:
    return list(
        db.scalars(
            select(UploadedFile)
            .where(UploadedFile.user_id == current_user.id)
            .order_by(UploadedFile.created_at.desc())
        )
    )


@router.post("/billing/checkout", response_model=CheckoutResponse)
def checkout(
    payload: CheckoutRequest,
    current_user: User = Depends(get_current_user),
) -> CheckoutResponse:
    url = create_checkout_session(current_user, payload.plan, payload.success_url, payload.cancel_url)
    return CheckoutResponse(checkout_url=url)


@router.post("/billing/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)) -> dict[str, str]:
    settings = get_settings()
    payload = await request.body()
    signature = request.headers.get("stripe-signature")

    if settings.stripe_webhook_secret and signature:
        try:
            event = stripe.Webhook.construct_event(payload, signature, settings.stripe_webhook_secret)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid payload") from exc
        except stripe.SignatureVerificationError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid signature") from exc
    else:
        event = await request.json()

    if event.get("type") == "checkout.session.completed":
        session = event["data"]["object"]
        metadata = session.get("metadata", {})
        user_id = metadata.get("user_id")
        plan = metadata.get("plan", "starter")
        if user_id:
            user = db.get(User, int(user_id))
            if user:
                user.plan = plan
                user.subscription_status = "active"
                user.stripe_customer_id = session.get("customer")
                db.commit()

    if event.get("type") in {"customer.subscription.deleted", "customer.subscription.paused"}:
        customer_id = event["data"]["object"].get("customer")
        user = db.scalar(select(User).where(User.stripe_customer_id == customer_id))
        if user:
            user.subscription_status = "canceled"
            user.plan = "free"
            db.commit()

    return {"status": "received"}


@router.get("/analytics")
def analytics(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict[str, int]:
    generation_count = db.scalar(select(func.count(Generation.id)).where(Generation.user_id == current_user.id)) or 0
    upload_count = db.scalar(select(func.count(UploadedFile.id)).where(UploadedFile.user_id == current_user.id)) or 0
    return {"generations": generation_count, "uploads": upload_count}


@router.get("/admin/users", response_model=list[UserRead])
def admin_users(_: User = Depends(require_admin), db: Session = Depends(get_db)) -> list[User]:
    return list(db.scalars(select(User).order_by(User.created_at.desc()).limit(100)))


@router.get("/admin/analytics")
def admin_analytics(_: User = Depends(require_admin), db: Session = Depends(get_db)) -> dict[str, int]:
    return {
        "users": db.scalar(select(func.count(User.id))) or 0,
        "generations": db.scalar(select(func.count(Generation.id))) or 0,
        "uploads": db.scalar(select(func.count(UploadedFile.id))) or 0,
    }
