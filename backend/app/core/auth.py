
import json
import secrets
import hashlib
import hmac
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[3] / "data"
USER_FILE = DATA_DIR / "users.json"


def load_users():
    if not USER_FILE.exists():
        return {}

    with open(USER_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


def save_users(users):
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    with open(USER_FILE, "w", encoding="utf-8") as file:
        json.dump(users, file, indent=4)


def hash_password(password, salt=None):
    if salt is None:
        salt = secrets.token_hex(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        bytes.fromhex(salt),
        310000
    ).hex()

    return salt, password_hash


def verify_password(password, salt, stored_hash):
    _, password_hash = hash_password(password, salt)
    return hmac.compare_digest(password_hash, stored_hash)


def signup_user(name, email, password):
    users = load_users()
    email = email.strip().lower()

    for token, user in users.items():
        if user.get("email") == email:
            return None

    salt, password_hash = hash_password(password)
    token = secrets.token_urlsafe(32)

    users[token] = {
        "name": name.strip(),
        "email": email,
        "password_salt": salt,
        "password_hash": password_hash,
        "profile": {
            "diet": "veg",
            "allergens": [],
            "city": "",
            "budget": 500
        }
    }

    save_users(users)
    return token


def login_user(email, password):
    users = load_users()
    email = email.strip().lower()

    for token, user in users.items():
        if user.get("email") == email:
            if verify_password(
                password,
                user.get("password_salt", ""),
                user.get("password_hash", "")
            ):
                return token

    return None


def create_user_token(profile):
    token = secrets.token_urlsafe(32)

    users = load_users()
    users[token] = {"profile": profile}

    save_users(users)
    return token


def get_user(token):
    users = load_users()
    return users.get(token)


def update_user_profile(token, profile):
    users = load_users()

    if token not in users:
        return False

    users[token]["profile"] = profile
    save_users(users)
    return True
