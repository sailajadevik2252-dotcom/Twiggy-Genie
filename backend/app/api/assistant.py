from fastapi import APIRouter
from pydantic import BaseModel, Field

from backend.app.services.ai_agent import understand_request

router = APIRouter(prefix="/api/assistant", tags=["AI Assistant"])


class AssistantRequest(BaseModel):
    message: str = Field(min_length=1)


@router.post("/understand")
def understand_user_request(request: AssistantRequest):
    result = understand_request(request.message)

    return {
        "original_message": request.message,
        "understood_preferences": result,
        "message": "Request analysed successfully."
    }