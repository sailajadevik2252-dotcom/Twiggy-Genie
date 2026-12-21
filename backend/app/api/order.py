from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from backend.app.core.auth import get_user
from backend.app.services.order_service import (
    preview_order,
    place_order,
    track_order,
    cancel_order,
    update_order_status
)

router = APIRouter(prefix="/api/orders", tags=["Orders"])

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    if get_user(token) is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    return token


@router.post("/preview")
def preview_user_order(token: str = Depends(get_current_user)):
    result = preview_order(token)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])

    return result


@router.post("/place")
def place_user_order(
    confirmation_id: str,
    token: str = Depends(get_current_user)
):
    result = place_order(token, confirmation_id)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])

    return result


@router.get("/track/{order_id}")
def track_user_order(
    order_id: str,
    token: str = Depends(get_current_user)
):
    result = track_order(order_id, token)

    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")

    return result


@router.post("/cancel/{order_id}")
def cancel_user_order(
    order_id: str,
    token: str = Depends(get_current_user)
):
    result = cancel_order(order_id, token)

    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])

    return result

@router.post("/simulate/{order_id}")
def simulate_order_status(
    order_id: str,
    status: str,
    token: str = Depends(get_current_user)
):
    result = update_order_status(order_id, status.upper())

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    if "error" in result:
        raise HTTPException(
            status_code=400,
            detail=result["error"]
        )

    return {
        "message": "Order status updated successfully",
        "order": result
    }