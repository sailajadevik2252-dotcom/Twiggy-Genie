import json
import secrets
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[3] / "data"
USER_FILE = DATA_DIR / "users.json"


def load_users():
    if not USER_FILE.exists():
        return {}

    with open(USER_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


def create_user_token(profile):
    token = secrets.token_urlsafe(32)

    users = load_users()
    users[token] = {"profile": profile}

    with open(USER_FILE, "w", encoding="utf-8") as file:
        json.dump(users, file, indent=4)

    return token


def get_user(token):
    users = load_users()
    return users.get(token)