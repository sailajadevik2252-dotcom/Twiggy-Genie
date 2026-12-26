import json
from pathlib import Path

from backend.app.core.auth import get_user

DATA_DIR = Path(__file__).resolve().parents[3] / "data"

# Temporary in-memory carts, separated by user token
user_carts = {}


def load_dishes():
    file_path = DATA_DIR / "dishes.json"

    with open(file_path, "r", encoding="utf-8") as file:
        return json.load(file)
def load_restaurants():
    file_path = DATA_DIR / "restaurants.json"

    with open(file_path, "r", encoding="utf-8") as file:
        return json.load(file)

def validate_dish(dish, profile):
    diet = profile.get("diet", "nonveg").lower()
    allergens = [
        item.lower()
        for item in profile.get("allergens", [])
    ]

    veg_type = dish.get("veg_type", "").lower()

    # Diet checks
    if diet == "jain" :
        if veg_type !="veg" or not dish.get("jain_friendly", False):
         return "This dish is not Jain-friendly."

    if diet == "veg" and veg_type != "veg":
        return "This dish is not suitable for a vegetarian."

    if diet == "eggetarian" and veg_type not in ["veg", "egg"]:
        return "This dish is not suitable for an eggetarian."

    # Allergen checks
    dish_allergens = [
        item.lower()
        for item in dish.get("allergens", [])
    ]

    matched_allergens = set(allergens).intersection(dish_allergens)

    if matched_allergens:
        return (
            "Allergen warning: this dish contains "
            + ", ".join(sorted(matched_allergens))
            + "."
        )

    return None


def add_to_cart(user_id, dish_id, quantity=1):
    user = get_user(user_id)

    if user is None:
        return {"error": "Invalid or expired user token."}

    profile = user["profile"]
    dishes = load_dishes()

    dish = next(
        (item for item in dishes if item["id"] == dish_id),
        None
    )

    if dish is None:
        return None
    restaurants = load_restaurants()

    restaurant = next(
        (
            item for item in restaurants
            if item["id"] == dish["restaurant_id"]
        ),
        None
    )

    if restaurant is None or not restaurant.get("is_open", False):
        return {"error": "This restaurant is currently closed."}

    # Check diet and allergens
    validation_error = validate_dish(dish, profile)

    if validation_error:
        return {"error": validation_error}

    cart = user_carts.setdefault(user_id, {})

    # Calculate proposed cart total before adding
    current_total = sum(
        entry["dish"]["price"] * entry["quantity"]
        for entry in cart.values()
    )

    proposed_total = current_total + (dish["price"] * quantity)
    budget = profile.get("budget", 500)

    if proposed_total > budget:
        return {
            "error": (
                f"Budget exceeded! Your budget is ₹{budget}, "
                f"but the new cart total would be ₹{proposed_total}."
            )
        }

    # Add dish only after all checks pass
    if dish_id in cart:
        cart[dish_id]["quantity"] += quantity
    else:
        cart[dish_id] = {
            "dish": dish,
            "quantity": quantity
        }

    return view_cart(user_id)

def view_cart(user_id):
    cart = user_carts.get(user_id, {})

    items = []
    total = 0

    for dish_id, entry in cart.items():
        dish = entry["dish"]
        quantity = entry["quantity"]
        subtotal = dish["price"] * quantity

        items.append({
            "dish_id": dish_id,
            "name": dish["name"],
            "price": dish["price"],
            "quantity": quantity,
            "subtotal": subtotal
        })

        total += subtotal

    return {
        "items": items,
        "total_items": sum(item["quantity"] for item in items),
        "total_price": total
    }


def update_cart_quantity(user_id, dish_id, quantity):
    user = get_user(user_id)

    if user is None:
        return {"error": "Invalid or expired user token."}

    cart = user_carts.get(user_id, {})

    if dish_id not in cart:
        return {"error": "Dish not found in cart."}

    if quantity < 1:
        return {"error": "Quantity must be at least 1."}

    profile = user["profile"]
    dish = cart[dish_id]["dish"]

    current_total = sum(
        entry["dish"]["price"] * entry["quantity"]
        for entry in cart.values()
    )

    proposed_total = (
        current_total
        - dish["price"] * cart[dish_id]["quantity"]
        + dish["price"] * quantity
    )

    budget = profile.get("budget", 500)

    if proposed_total > budget:
        return {"error": f"Budget exceeded! Your budget is ₹{budget}."}

    cart[dish_id]["quantity"] = quantity

    return view_cart(user_id)


def remove_from_cart(user_id, dish_id):
    user = get_user(user_id)

    if user is None:
        return {"error": "Invalid or expired user token."}

    cart = user_carts.get(user_id, {})

    if dish_id not in cart:
        return {"error": "Dish not found in cart."}

    del cart[dish_id]

    return view_cart(user_id)