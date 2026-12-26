import json
from pathlib import Path

from backend.app.services.eta_service import calculate_delivery_eta

DATA_DIR = Path(__file__).resolve().parents[3] / "data"


def load_restaurants():
    file_path = DATA_DIR / "restaurants.json"

    with open(file_path, "r", encoding="utf-8") as file:
        return json.load(file)


def load_dishes():
    file_path = DATA_DIR / "dishes.json"

    with open(file_path, "r", encoding="utf-8") as file:
        return json.load(file)


def search_restaurants(
    city=None,
    cuisine=None,
    min_rating=None,
    veg_type=None,
    max_price=None,
    customer_lat=None,
    customer_lng=None,
    restaurant_only=False,
    include_closed=False
):
    restaurants = load_restaurants()
    dishes = load_dishes()

    results = []

    for restaurant in restaurants:

        # Include closed restaurants when requested
        if not include_closed and not restaurant.get("is_open", False):
            continue

        if city and restaurant.get("city", "").lower() != city.lower():
            continue

        if cuisine and cuisine.lower() not in restaurant.get("cuisine", "").lower():
            continue

        if min_rating is not None and restaurant.get("rating", 0) < min_rating:
            continue

        restaurant_dishes = [
            dish for dish in dishes
            if dish.get("restaurant_id") == restaurant.get("id")
        ]

        # Apply food filters only for food searches
        if not restaurant_only:

            if veg_type:
                restaurant_dishes = [
                    dish for dish in restaurant_dishes
                    if dish.get("veg_type", "").lower() == veg_type.lower()
                ]

            if max_price is not None:
                restaurant_dishes = [
                    dish for dish in restaurant_dishes
                    if dish.get("price", 0) <= max_price
                ]

            if not restaurant_dishes:
                continue

        restaurant_result = {
            key: value
            for key, value in restaurant.items()
            if key != "description"
        }

        restaurant_result["matching_dishes_count"] = len(restaurant_dishes)

        if customer_lat is not None and customer_lng is not None and restaurant.get("is_open", False):

            fastest_dish = min(
                restaurant_dishes,
                key=lambda dish: dish.get("prep_minutes", 0),
                default=None
            )

            if fastest_dish:
                eta = calculate_delivery_eta(
                    restaurant=restaurant,
                    prep_minutes=fastest_dish.get("prep_minutes", 0),
                    customer_lat=customer_lat,
                    customer_lng=customer_lng
                )

                restaurant_result["delivery_eta"] = eta

        results.append(restaurant_result)

    return results