from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Literal

from backend.app.core.auth import create_user_token

router = APIRouter(prefix="/api/eval", tags=["Authentication"])


class UserProfile(BaseModel):
    diet: Literal["veg", "jain", "eggetarian", "nonveg"]
    allergens: list[str] = Field(default_factory=list)
    city: str = Field(min_length=2)
    budget: float = Field(default=500, gt=0)


@router.post("/token")
def generate_token(profile: UserProfile):
    token = create_user_token(profile.model_dump())

    return {
        "token": token,
        "message": "User profile created successfully"
    }