from fastapi import APIRouter, Query
from backend.app.services.restaurant_service import search_restaurants

router = APIRouter(prefix="/api/restaurants", tags=["Restaurants"])


@router.get("/search")
def restaurant_search(
    city: str | None = Query(default=None),
    cuisine: str | None = Query(default=None),
    min_rating: float | None = Query(default=None, ge=0, le=5),
    veg_type: str | None = Query(default=None, pattern="^(veg|egg|nonveg)$"),
    max_price: float | None = Query(default=None, gt=0),
    customer_lat: float | None = Query(default=None),
    customer_lng: float | None = Query(default=None)
):
    results = search_restaurants(
        city=city,
        cuisine=cuisine,
        min_rating=min_rating,
        veg_type=veg_type,
        max_price=max_price,
        customer_lat=customer_lat,
        customer_lng=customer_lng
    )

    return {
        "count": len(results),
        "restaurants": results
    }