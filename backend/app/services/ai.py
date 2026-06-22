from fastapi import HTTPException, status
from openai import OpenAI

from app.core.config import get_settings


def generate_text(prompt: str) -> str:
    settings = get_settings()
    if not settings.openai_api_key:
        return "Demo response: add OPENAI_API_KEY to enable live AI text generation."

    client = OpenAI(api_key=settings.openai_api_key)
    response = client.responses.create(
        model=settings.openai_model,
        input=prompt,
    )
    text = response.output_text
    if not text:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="AI provider returned no text")
    return text
