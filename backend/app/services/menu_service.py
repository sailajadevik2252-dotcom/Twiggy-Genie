import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[3] / "data"


def load_dishes():
    file_path = DATA_DIR / "dishes.json"

    with open(file_path, "r", encoding="utf-8") as file:
        return json.load(file)


def get_menu(restaurant_id):
    dishes = load_dishes()

    results = [
        dish for dish in dishes
        if dish.get("restaurant_id") == restaurant_id
    ]

    return results