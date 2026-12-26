from pydantic import AnyHttpUrl

from mcp.server import MCPServer
from mcp.server.auth.provider import AccessToken, TokenVerifier
from mcp.server.auth.settings import AuthSettings
from mcp.server.auth.middleware.auth_context import get_access_token

from backend.app.core.auth import get_user
from backend.app.services.restaurant_service import (
    search_restaurants as search_restaurants_service,
    load_restaurants,
    load_dishes,
)
from backend.app.services.cart_service import (
    add_to_cart as add_to_cart_service,
    view_cart as view_cart_service,
)
from backend.app.services.order_service import (
    preview_order as preview_order_service,
    place_order as place_order_service,
    track_order as track_order_service,
    cancel_order as cancel_order_service,
)

RESOURCE_URL = "http://127.0.0.1:8001/mcp"


class TwiggyTokenVerifier(TokenVerifier):
    async def verify_token(self, token: str) -> AccessToken | None:
        user = get_user(token)

        if user is None:
            return None

        return AccessToken(
            token=token,
            client_id="twiggy-genie",
            scopes=[],
            resource=RESOURCE_URL,
            subject=token,
        )


mcp = MCPServer(
    "Twiggy Genie",
    token_verifier=TwiggyTokenVerifier(),
    auth=AuthSettings(
        issuer_url=AnyHttpUrl("http://127.0.0.1:8000"),
        resource_server_url=AnyHttpUrl(RESOURCE_URL),
        required_scopes=[],
        validate_token_resource=True,
    ),
)


def current_user_id():
    access_token = get_access_token()

    if access_token is None or not access_token.subject:
        return None

    user_id = access_token.subject

    if get_user(user_id) is None:
        return None

    return user_id


@mcp.tool()
def search_restaurants(city: str, cuisine: str = "") -> dict:
    """Search open restaurants in a city."""
    if current_user_id() is None:
        return {"error": "Authentication required."}

    results = search_restaurants_service(
        city=city,
        cuisine=cuisine or None,
    )
    safe_results = [
    {
        key: value
        for key, value in restaurant.items()
        if key != "description"
    }
    for restaurant in results
]

    return {"restaurants": safe_results, "count": len(safe_results)}



@mcp.tool()
def get_menu(restaurant_id: str) -> dict:
    """Get dishes from an open restaurant."""
    if current_user_id() is None:
        return {"error": "Authentication required."}

    restaurants = load_restaurants()

    if not any(
        r["id"] == restaurant_id and r.get("is_open")
        for r in restaurants
    ):
        return {"error": "Restaurant not found or closed."}

    dishes = [
        dish for dish in load_dishes()
        if dish["restaurant_id"] == restaurant_id
    ]

    return {"restaurant_id": restaurant_id, "dishes": dishes}


@mcp.tool()
def add_to_cart(dish_id: str, quantity: int = 1) -> dict:
    """Add a dish to the authenticated user's cart."""
    user_id = current_user_id()

    if user_id is None:
        return {"error": "Authentication required."}

    if quantity < 1:
        return {"error": "Quantity must be at least 1."}

    result = add_to_cart_service(user_id, dish_id, quantity)

    return result if result is not None else {"error": "Dish not found."}


@mcp.tool()
def view_cart() -> dict:
    """View the authenticated user's cart."""
    user_id = current_user_id()

    if user_id is None:
        return {"error": "Authentication required."}

    return view_cart_service(user_id)


@mcp.tool()
def preview_order() -> dict:
    """Preview the cart and create a confirmation ID."""
    user_id = current_user_id()

    if user_id is None:
        return {"error": "Authentication required."}

    return preview_order_service(user_id)


@mcp.tool()
def place_order(confirmation_id: str) -> dict:
    """Place an order using a valid confirmation ID."""
    user_id = current_user_id()

    if user_id is None:
        return {"error": "Authentication required."}

    return place_order_service(user_id, confirmation_id)


@mcp.tool()
def track_order(order_id: str) -> dict:
    """Track an order belonging to the authenticated user."""
    user_id = current_user_id()

    if user_id is None:
        return {"error": "Authentication required."}

    result = track_order_service(order_id, user_id)

    return result if result is not None else {"error": "Order not found."}


@mcp.tool()
def cancel_order(order_id: str) -> dict:
    """Cancel an eligible order belonging to the authenticated user."""
    user_id = current_user_id()

    if user_id is None:
        return {"error": "Authentication required."}

    result = cancel_order_service(order_id, user_id)

    return result if result is not None else {"error": "Order not found."}


if __name__ == "__main__":
    mcp.run(
        transport="streamable-http",
        host="127.0.0.1",
        port=8001,
    )