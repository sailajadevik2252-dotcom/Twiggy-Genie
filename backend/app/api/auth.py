
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import Literal

from backend.app.core.auth import (
    create_user_token,
    signup_user,
    login_user,
    update_user_profile,
    get_user
)

router = APIRouter(prefix="/api/eval", tags=["Authentication"])
security = HTTPBearer()


class SignupRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class UserProfile(BaseModel):
    diet: Literal["veg", "jain", "eggetarian", "nonveg"]
    allergens: list[str] = Field(default_factory=list)
    city: str = Field(min_length=2)
    budget: float = Field(default=500, gt=0)


@router.post("/signup")
def signup(data: SignupRequest):
    if "@" not in data.email or "." not in data.email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Invalid email address")

    token = signup_user(data.name, data.email, data.password)

    if token is None:
        raise HTTPException(status_code=409, detail="Email already registered")

    return {"token": token, "message": "Account created successfully"}


@router.post("/login")
def login(data: LoginRequest):
    token = login_user(data.email, data.password)

    if token is None:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {"token": token, "message": "Login successful"}


@router.put("/profile")
def save_profile(
    profile: UserProfile,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    if not get_user(token):
        raise HTTPException(status_code=401, detail="Invalid authentication token")

    update_user_profile(token, profile.model_dump())

    return {"message": "Profile updated successfully"}


@router.post("/token")
def generate_token(profile: UserProfile):
    token = create_user_token(profile.model_dump())

    return {
        "token": token,
        "message": "User profile created successfully"
    }
