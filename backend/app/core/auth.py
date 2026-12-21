import secrets

# Temporary user storage
users = {}


def create_user_token(profile):
    token = secrets.token_urlsafe(32)

    users[token] = {
        "profile": profile
    }

    return token


def get_user(token):
    return users.get(token)