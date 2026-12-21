import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

files = [
    "restaurants.json",
    "dishes.json",
    "intents.json"
]

for filename in files:
    file_path = DATA_DIR / filename

    with open(file_path, "r", encoding="utf-8") as file:
        data = json.load(file)

    print(f"{filename}: Loaded successfully")
    print(f"Records: {len(data)}")
    print("-" * 30)