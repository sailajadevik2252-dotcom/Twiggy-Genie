from fastapi import APIRouter, HTTPException, Query, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from backend.app.services.cart_service import (
    add_to_cart,
    view_cart,
    update_cart_quantity,
    remove_from_cart,
)

from backend.app.core.auth import get_user

router = APIRouter(prefix="/api/cart", tags=["Cart"])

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


@router.post("/add")
def add_item(
    dish_id: str,
    quantity: int = Query(default=1, ge=1),
    token: str = Depends(get_current_user)
):
    cart = add_to_cart(token, dish_id, quantity)

    if cart is None:
        raise HTTPException(
            status_code=404,
            detail="Dish not found"
        )

    if "error" in cart:
        raise HTTPException(
            status_code=400,
            detail=cart["error"]
        )

    return {
        "message": "Dish added to cart successfully",
        "cart": cart
    }


@router.get("/")
def get_cart(token: str = Depends(get_current_user)):
    return view_cart(token)
@router.put("/update")
def update_item(
    dish_id: str,
    quantity: int = Query(ge=1),
    token: str = Depends(get_current_user)
):
    cart = update_cart_quantity(token, dish_id, quantity)

    if "error" in cart:
        raise HTTPException(status_code=400, detail=cart["error"])

    return {
        "message": "Cart quantity updated successfully",
        "cart": cart
    }


@router.delete("/remove/{dish_id}")
def remove_item(
    dish_id: str,
    token: str = Depends(get_current_user)
):
    cart = remove_from_cart(token, dish_id)

    if "error" in cart:
        raise HTTPException(status_code=400, detail=cart["error"])

    return {
        "message": "Dish removed from cart successfully",
        "cart": cart
    }