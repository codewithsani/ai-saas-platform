from fastapi import HTTPException, status
import stripe

from app.core.config import get_settings
from app.models import User


def create_checkout_session(user: User, plan: str, success_url: str, cancel_url: str) -> str:
    settings = get_settings()
    if not settings.stripe_secret_key:
        return success_url

    price_map = {
        "starter": settings.stripe_price_starter,
        "pro": settings.stripe_price_pro,
    }
    price_id = price_map.get(plan)
    if not price_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown subscription plan")

    stripe.api_key = settings.stripe_secret_key
    session = stripe.checkout.Session.create(
        mode="subscription",
        customer_email=user.email,
        line_items=[{"price": price_id, "quantity": 1}],
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={"user_id": str(user.id), "plan": plan},
    )
    return session.url
