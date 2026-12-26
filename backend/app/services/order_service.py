import secrets
import json
import sqlite3

from pathlib import Path
from datetime import datetime, timedelta

from backend.app.services.cart_service import view_cart, user_carts
from backend.app.services.restaurant_service import load_restaurants


# SQLite database location
DATA_DIR = Path(__file__).resolve().parents[3] / "data"
DB_PATH = DATA_DIR / "orders.db"


# Initialize database
def init_database():
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS orders (
                order_id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                order_data TEXT NOT NULL
            )
        """)


# Load saved orders
def load_orders():
    with sqlite3.connect(DB_PATH) as conn:
        rows = conn.execute(
            "SELECT order_id, order_data FROM orders"
        ).fetchall()

    return {
        order_id: json.loads(order_data)
        for order_id, order_data in rows
    }


# Save order permanently
def save_order(order):
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("""
            INSERT OR REPLACE INTO orders
            (order_id, user_id, order_data)
            VALUES (?, ?, ?)
        """, (
            order["order_id"],
            order["user_id"],
            json.dumps(order)
        ))


init_database()

orders = load_orders()
pending_confirmations = {}


# Check whether all restaurants are open
def check_restaurants_open(user_id):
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
            return False, f"Restaurant {restaurant_id} is closed."

    return True, None


# Preview order
def preview_order(user_id):
    cart = view_cart(user_id)

    if not cart["items"]:
        return {"error": "Your cart is empty."}

    if cart["total_price"] > 2000:
        return {
            "error": "Your order total exceeds ₹2,000. Please review your cart.",
            "requires_reconfirmation": True,
            "total_price": cart["total_price"]
        }

    is_open, error = check_restaurants_open(user_id)

    if not is_open:
        return {"error": error}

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


# Place order
def place_order(user_id, confirmation_id):
    confirmation = pending_confirmations.get(confirmation_id)

    if confirmation is None:
        return {"error": "Invalid confirmation ID."}

    if confirmation["user_id"] != user_id:
        return {"error": "Confirmation ID does not belong to this user."}

    if datetime.now() > confirmation["expires_at"]:
        del pending_confirmations[confirmation_id]
        return {
            "error": "Confirmation ID has expired. Preview your cart again."
        }

    current_cart = view_cart(user_id)

    if current_cart["total_price"] > 2000:
        del pending_confirmations[confirmation_id]
        return {
            "error": "Order exceeds ₹2,000. Please review and confirm again.",
            "requires_reconfirmation": True,
            "total_price": current_cart["total_price"]
        }

    if current_cart != confirmation["cart"]:
        del pending_confirmations[confirmation_id]
        return {
            "error": "Cart changed. Please preview your order again."
        }

    is_open, error = check_restaurants_open(user_id)

    if not is_open:
        del pending_confirmations[confirmation_id]
        return {"error": error}

    order_id = "TG-" + secrets.token_hex(4).upper()

    order = {
        "order_id": order_id,
        "user_id": user_id,
        "items": current_cart["items"],
        "total_price": current_cart["total_price"],
        "status": "PLACED",
        "created_at": datetime.now().isoformat()
    }

    save_order(order)
    orders[order_id] = order

    user_carts[user_id] = {}
    del pending_confirmations[confirmation_id]

    return order


# Track order
def track_order(order_id, user_id):
    with sqlite3.connect(DB_PATH) as conn:
        row = conn.execute(
            """
            SELECT order_data FROM orders
            WHERE order_id = ? AND user_id = ?
            """,
            (order_id, user_id)
        ).fetchone()

    if row is None:
        return None

    order = json.loads(row[0])
    orders[order_id] = order

    return order


# Update order status
def update_order_status(order_id, status, user_id=None):
    with sqlite3.connect(DB_PATH) as conn:
        row = conn.execute(
            "SELECT order_data FROM orders WHERE order_id = ?",
            (order_id,)
        ).fetchone()

    if row is None:
        return None

    order = json.loads(row[0])

    if user_id is not None and order.get("user_id") != user_id:
        return {
            "error": "You are not authorized to update this order."
        }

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

    save_order(order)
    orders[order_id] = order

    return order


# Cancel order
def cancel_order(order_id, user_id):
    order = track_order(order_id, user_id)

    if order is None:
        return None

    if order["status"] not in ["PLACED", "ACCEPTED"]:
        return {
            "error": "Order cannot be cancelled at this stage."
        }

    return update_order_status(
        order_id,
        "CANCELLED",
        user_id
    )