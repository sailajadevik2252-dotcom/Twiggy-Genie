import secrets
from datetime import datetime, timedelta

from backend.app.services.cart_service import view_cart, user_carts
from backend.app.services.restaurant_service import load_restaurants

orders = {}
pending_confirmations = {}


def preview_order(user_id):
    cart = view_cart(user_id)

    if not cart["items"]:
        return {"error": "Your cart is empty."}

    cart_entries = user_carts.get(user_id, {})
    restaurant_ids = {
        entry["dish"]["restaurant_id"]
        for entry in cart_entries.values()
    }

    restaurants = load_restaurants()

    for restaurant_id in restaurant_ids:
        restaurant = next(
            (r for r in restaurants if r["id"] == restaurant_id),
            None
        )

        if restaurant is None or not restaurant.get("is_open", False):
            return {"error": f"Restaurant {restaurant_id} is closed."}

    confirmation_id = secrets.token_urlsafe(16)

    pending_confirmations[confirmation_id] = {
        "user_id": user_id,
        "cart": cart,
        "expires_at": datetime.now() + timedelta(minutes=5)
    }

    return {
        "confirmation_id": confirmation_id,
        "items": cart["items"],
        "total_price": cart["total_price"],
        "message": "Please confirm your order before placing it."
    }


def place_order(user_id, confirmation_id):
    confirmation = pending_confirmations.get(confirmation_id)

    if confirmation is None:
        return {"error": "Invalid confirmation ID."}

    if confirmation["user_id"] != user_id:
        return {"error": "Confirmation ID does not belong to this user."}

    if datetime.now() > confirmation["expires_at"]:
        del pending_confirmations[confirmation_id]
        return {"error": "Confirmation ID has expired. Preview your cart again."}

    current_cart = view_cart(user_id)

    if current_cart != confirmation["cart"]:
        del pending_confirmations[confirmation_id]
        return {"error": "Cart changed. Please preview your order again."}

    cart_entries = user_carts.get(user_id, {})
    restaurant_ids = {
        entry["dish"]["restaurant_id"]
        for entry in cart_entries.values()
    }

    restaurants = load_restaurants()

    for restaurant_id in restaurant_ids:
        restaurant = next(
            (r for r in restaurants if r["id"] == restaurant_id),
            None
        )

        if restaurant is None or not restaurant.get("is_open", False):
            return {"error": f"Restaurant {restaurant_id} is closed."}

    order_id = "TG-" + secrets.token_hex(4).upper()

    order = {
        "order_id": order_id,
        "user_id": user_id,
        "items": current_cart["items"],
        "total_price": current_cart["total_price"],
        "status": "PLACED",
        "created_at": datetime.now().isoformat()
    }

    orders[order_id] = order
    user_carts[user_id] = {}
    del pending_confirmations[confirmation_id]

    return order


def track_order(order_id, user_id):
    order = orders.get(order_id)

    if order is None or order["user_id"] != user_id:
        return None

    return order


def update_order_status(order_id, status):
    order = orders.get(order_id)

    if order is None:
        return None

    allowed_transitions = {
        "PLACED": ["ACCEPTED", "CANCELLED"],
        "ACCEPTED": ["PREPARING", "CANCELLED"],
        "PREPARING": ["OUT_FOR_DELIVERY"],
        "OUT_FOR_DELIVERY": ["DELIVERED"],
        "DELIVERED": [],
        "CANCELLED": []
    }

    if status not in allowed_transitions.get(order["status"], []):
        return {"error": "Invalid order status transition."}

    order["status"] = status
    return order


def cancel_order(order_id, user_id):
    return update_order_status_for_user(order_id, user_id)


def update_order_status_for_user(order_id, user_id):
    order = track_order(order_id, user_id)

    if order is None:
        return None

    if order["status"] not in ["PLACED", "ACCEPTED"]:
        return {"error": "Order cannot be cancelled at this stage."}

    return update_order_status(order_id, "CANCELLED")