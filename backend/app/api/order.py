
from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from backend.app.core.auth import get_user

from backend.app.services.order_service import(
    
    preview_order,
    place_order,
    confirm_high_value_order,
    track_order,
    cancel_order,
    update_order_status,
    get_order_history
)

router = APIRouter(prefix="/api/orders", tags=["Orders"])

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    user = get_user(token)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    return token
@router.post("/confirm-high-value")
def confirm_high_value_order_api(
    confirmation_id: str,
    token: str = Depends(get_current_user)
):
    result = confirm_high_value_order(token, confirmation_id)

    if "error" in result:
        raise HTTPException(
            status_code=400,
            detail=result
        )

    return result


@router.post("/preview")
def order_preview(token: str = Depends(get_current_user)):
    result = preview_order(token)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result)

    return result


@router.post("/place")
def place_order_api(
    confirmation_id: str,
    token: str = Depends(get_current_user)
):
    result = place_order(token, confirmation_id)

    if "error" in result:
        raise HTTPException(
            status_code=400,
            detail=result
        )

    return result


@router.get("/track/{order_id}")
def track_order_api(
    order_id: str,
    token: str = Depends(get_current_user)
):
    result = track_order(order_id, token)

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    return result

# Get order history
@router.get("/history")
def order_history_api(
    token: str = Depends(get_current_user)
):
    return get_order_history(token)


@router.post("/cancel/{order_id}")
def cancel_order_api(
    order_id: str,
    token: str = Depends(get_current_user)
):
    result = cancel_order(order_id, token)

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

    return result


@router.post("/simulate/{order_id}")
def simulate_order_status(
    order_id: str,
    status: str = Query(...),
    token: str = Depends(get_current_user)
):
    result = update_order_status(order_id, status, token)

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

    return result
