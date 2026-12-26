from fastapi import APIRouter, Query, HTTPException

from backend.app.services.restaurant_service import (
    search_restaurants,
    load_restaurants,
    load_dishes
)

router = APIRouter(
    prefix="/api/restaurants",
    tags=["Restaurants"]
)


@router.get("/search")
def restaurant_search(
    city: str | None = Query(default=None),
    cuisine: str | None = Query(default=None),
    min_rating: float | None = Query(default=None, ge=0, le=5),
    veg_type: str | None = Query(
        default=None,
        pattern="^(veg|egg|nonveg)$"
    ),
    max_price: float | None = Query(default=None, gt=0),
    customer_lat: float | None = Query(default=None),
    customer_lng: float | None = Query(default=None),
    restaurant_only: bool = Query(default=False),
    include_closed: bool = Query(default=False)
):

    results = search_restaurants(
        city=city,
        cuisine=cuisine,
        min_rating=min_rating,
        veg_type=veg_type,
        max_price=max_price,
        customer_lat=customer_lat,
        customer_lng=customer_lng,
        restaurant_only=restaurant_only,
        include_closed=include_closed
    )

    return {
        "count": len(results),
        "restaurants": results
    }


@router.get("/{restaurant_id}/menu")
def get_restaurant_menu(restaurant_id: str):

    restaurants = load_restaurants()

    restaurant = next(
        (
            r for r in restaurants
            if r["id"] == restaurant_id
            and r.get("is_open", False)
        ),
        None
    )

    if restaurant is None:
        raise HTTPException(
            status_code=404,
            detail="Restaurant not found or closed."
        )

    dishes = [
        dish for dish in load_dishes()
        if dish["restaurant_id"] == restaurant_id
    ]

    return {
        "restaurant": restaurant,
        "dishes": dishes,
        "count": len(dishes)
    }