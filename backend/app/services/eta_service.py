from math import radians, sin, cos, sqrt, atan2


def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two locations in kilometers."""

    earth_radius = 6371

    lat1, lon1, lat2, lon2 = map(
        radians, [lat1, lon1, lat2, lon2]
    )

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        sin(dlat / 2) ** 2
        + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    )

    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    return earth_radius * c


def calculate_delivery_eta(
    restaurant,
    prep_minutes,
    customer_lat,
    customer_lng
):
    distance = calculate_distance(
        restaurant["lat"],
        restaurant["lng"],
        customer_lat,
        customer_lng
    )

    # Assume average delivery speed of 20 km/hour.
    travel_minutes = (distance / 20) * 60

    total_eta = prep_minutes + travel_minutes

    return {
        "distance_km": round(distance, 2),
        "prep_minutes": prep_minutes,
        "travel_minutes": round(travel_minutes),
        "total_eta_minutes": round(total_eta)
    }


if __name__ == "__main__":
    restaurant = {
        "lat": 17.3850,
        "lng": 78.4867
    }

    result = calculate_delivery_eta(
        restaurant=restaurant,
        prep_minutes=15,
        customer_lat=17.4000,
        customer_lng=78.4900
    )

    print(result)