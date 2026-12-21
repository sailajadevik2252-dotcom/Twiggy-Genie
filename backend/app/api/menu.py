from fastapi import APIRouter
from backend.app.services.menu_service import get_menu

router = APIRouter(prefix="/api/menu", tags=["Menu"])


@router.get("/{restaurant_id}")
def restaurant_menu(restaurant_id: str):
    dishes = get_menu(restaurant_id)

    return {
        "restaurant_id": restaurant_id,
        "count": len(dishes),
        "dishes": dishes
    }