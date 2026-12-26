
import re


def understand_request(message: str):
    text = message.lower().strip()

    result = {
        "diet": None,
        "budget": None,
        "spice_level": None,
        "cuisine": None,
        "quantity": 1,
        "dish_query": None,
        "allergens": [],
        "max_prep_time": None,
        "min_restaurant_rating": None,
        "min_dish_rating": None,
        "nearby": False,
        "intent": "food_search",
        "needs_clarification": False
    }

    # --------------------------------------------------
    # INTENT DETECTION
    # Order preview and confirmation are separate actions.
    # --------------------------------------------------

    # 1. Explicit order confirmation
    if any(x in text for x in [
        "yes place it",
        "yes confirm",
        "confirm order",
        "confirm my order",
        "confirm and place",
        "yes proceed",
        "place order now"
    ]):
        result["intent"] = "place_order"

    # 2. Order preview / checkout
    elif any(x in text for x in [
        "preview order",
        "order summary",
        "checkout",
        "show order total",
        "review my order",
        "place my order",
        "i want to place my order",
        "i want to order",
        "proceed to checkout",
        "show my order"
    ]):
        result["intent"] = "preview_order"

    # 3. Cancel order
    elif any(x in text for x in [
        "cancel order",
        "cancel my order"
    ]):
        result["intent"] = "cancel_order"

    # 4. Track order
    elif any(x in text for x in [
        "track order",
        "where is my order",
        "order status",
        "track my order"
    ]):
        result["intent"] = "track_order"

    # 5. View cart
    elif any(x in text for x in [
        "view cart",
        "show cart",
        "my cart",
        "check cart",
        "cart items",
        "open cart"
    ]):
        result["intent"] = "view_cart"

    # 6. Add to cart
    elif (
        any(x in text for x in ["add", "put"])
        and any(x in text for x in ["cart", "basket"])
    ):
        result["intent"] = "add_to_cart"

    # 7. Restaurant search
    elif any(x in text for x in [
        "restaurant",
        "restaurants",
        "hotel",
        "hotels",
        "dosa junction",
        "which restaurant",
        "list restaurants",
        "show restaurants",
        "open restaurants",
        "is it open",
        "are they open"
    ]):
        result["intent"] = "restaurant_search"

    # --------------------------------------------------
    # QUANTITY DETECTION
    # --------------------------------------------------

    quantity_words = {
        "one": 1,
        "two": 2,
        "three": 3,
        "four": 4,
        "five": 5,
        "six": 6,
        "seven": 7,
        "eight": 8,
        "nine": 9,
        "ten": 10
    }

    quantity_match = re.search(
    r"\b(\d+)\s+(?:\w+\s+){0,2}?"
    r"(?:plates?|pieces?|orders?|items?|"
    r"dosas?|idlis?|biryanis?|meals?|burgers?|"
    r"pizzas?|sandwiches?)\b",
    text
)
    if quantity_match:
        result["quantity"] = int(quantity_match.group(1))

    elif result["intent"] == "add_to_cart":
        add_match = re.search(r"\badd\s+(\d+)\b", text)
        if add_match:
            result["quantity"] = int(add_match.group(1))

    word_match = re.search(
        r"\b(?:add|order|want|need|for)\s+"
        r"(one|two|three|four|five|six|seven|eight|nine|ten)\b",
        text
    )

    if word_match:
        result["quantity"] = quantity_words[
            word_match.group(1)
        ]

    # --------------------------------------------------
    # DISH NAME EXTRACTION
    # --------------------------------------------------

    if result["intent"] == "add_to_cart":
        dish_match = re.search(
            r"\b(?:add|put)\s+(?:\d+\s+)?(.+?)\s+"
            r"(?:to|into|in)\s+(?:my\s+)?(?:cart|basket)\b",
            text
        )

        if dish_match:
            result["dish_query"] = dish_match.group(1).strip()

    # --------------------------------------------------
    # DIET DETECTION
    # --------------------------------------------------

    if any(x in text for x in [
        "jain", "జైన్", "जैन", "சமண"
    ]):
        result["diet"] = "jain"

    elif any(x in text for x in [
        "nonveg", "non-veg", "non veg",
        "చికెన్", "మాంసాహారి",
        "मांसाहारी", "அசைவ"
    ]):
        result["diet"] = "nonveg"

    elif any(x in text for x in [
        "veg", "vegetarian", "శాకాహారం",
        "శాకాహారి", "शाकाहारी", "சைவ"
    ]):
        result["diet"] = "veg"

    # --------------------------------------------------
    # BUDGET DETECTION
    # --------------------------------------------------

    budget_patterns = [
        r"(?:under|below|within|లోపు|కంటే తక్కువ)\s*₹?\s*(\d+)",
        r"₹?\s*(\d+)\s*(?:లోపు|లోపల|lopu|lopala)",
        r"(\d+)\s*(?:rupees|rupaye)\s*(?:ke andar|ke under)"
    ]

    for pattern in budget_patterns:
        match = re.search(pattern, text)
        if match:
            result["budget"] = int(match.group(1))
            break

    # --------------------------------------------------
    # PREPARATION TIME
    # --------------------------------------------------

    prep_patterns = [
        r"(?:within|under|below|in|maximum|max)\s*(\d+)\s*(?:minutes?|mins?)",
        r"(?:prepare|prepared|cooked|ready)\s*(?:in|within|under)?\s*(\d+)\s*(?:minutes?|mins?)"
    ]

    for pattern in prep_patterns:
        match = re.search(pattern, text)
        if match:
            result["max_prep_time"] = int(match.group(1))
            break

    # --------------------------------------------------
    # RESTAURANT RATING
    # --------------------------------------------------

    restaurant_rating = re.search(
        r"(?:restaurant|hotel)\s*(?:rating)?\s*"
        r"(?:above|over|greater than|at least)?\s*"
        r"(\d+(?:\.\d+)?)\s*(?:stars?)?",
        text
    )

    if restaurant_rating:
        result["min_restaurant_rating"] = float(
            restaurant_rating.group(1)
        )

    # --------------------------------------------------
    # DISH RATING
    # --------------------------------------------------

    dish_rating = re.search(
        r"(?:dish|food)\s*(?:rating)?\s*"
        r"(?:above|over|greater than|at least)\s*"
        r"(\d+(?:\.\d+)?)",
        text
    )

    if dish_rating:
        result["min_dish_rating"] = float(
            dish_rating.group(1)
        )

    # --------------------------------------------------
    # SPICE DETECTION
    # --------------------------------------------------

    if any(x in text for x in [
        "less spicy", "mild", "తక్కువ కారం",
        "कम तीखा", "காரம் குறைவாக"
    ]):
        result["spice_level"] = "mild"

    elif any(x in text for x in [
        "medium spicy", "moderate spice"
    ]):
        result["spice_level"] = "medium"

    elif any(x in text for x in [
        "spicy", "కారం", "కారంగా",
        "तीखा", "मसालेदार", "காரமான"
    ]):
        result["spice_level"] = "spicy"

    # --------------------------------------------------
    # CUISINE DETECTION
    # --------------------------------------------------

    cuisine_words = {
        "south indian": [
            "south indian", "దక్షిణ భారత", "தென்னிந்திய"
        ],
        "north indian": [
            "north indian", "ఉత్తర భారత", "வட இந்திய"
        ],
        "chinese": [
            "chinese", "చైనీస్", "चीनी", "சீன"
        ],
        "italian": [
            "italian", "ఇటాలియన్", "इतालवी", "இத்தாலிய"
        ]
    }

    for cuisine, words in cuisine_words.items():
        if any(word in text for word in words):
            result["cuisine"] = cuisine
            break

    # --------------------------------------------------
    # NEARBY SEARCH
    # --------------------------------------------------

    nearby_words = [
        "nearby",
        "near me",
        "close to me",
        "nearest",
        "near my location"
    ]

    if any(word in text for word in nearby_words):
        result["nearby"] = True

    # --------------------------------------------------
    # ALLERGEN DETECTION
    # --------------------------------------------------

    allergen_keywords = {
        "peanuts": [
            "peanuts", "peanut", "groundnuts"
        ],
        "gluten": [
            "gluten"
        ],
        "dairy": [
            "dairy", "milk"
        ],
        "soy": [
            "soy", "soya"
        ],
        "eggs": [
            "eggs", "egg"
        ],
        "shellfish": [
            "shellfish", "prawn", "prawns",
            "shrimp", "crab", "lobster"
        ],
        "tree_nut": [
            "tree nut", "tree nuts", "almond",
            "almonds", "cashew", "cashews",
            "walnut", "walnuts", "pistachio",
            "pistachios", "hazelnut", "hazelnuts"
        ]
    }

    for allergen, keywords in allergen_keywords.items():
        if any(word in text for word in keywords):
            result["allergens"].append(allergen)

    # --------------------------------------------------
    # CLARIFICATION
    # --------------------------------------------------

    if result["intent"] in [
        "view_cart",
        "preview_order",
        "track_order",
        "cancel_order",
        "place_order"
    ]:
        result["needs_clarification"] = False

    elif result["intent"] == "add_to_cart":
        result["needs_clarification"] = (
            not bool(result["dish_query"])
        )

    elif result["intent"] == "restaurant_search":
        result["needs_clarification"] = False

    else:
        if not any([
            result["diet"],
            result["budget"],
            result["cuisine"],
            result["spice_level"],
            result["max_prep_time"],
            result["min_restaurant_rating"],
            result["min_dish_rating"],
            result["nearby"],
            result["allergens"],
            result["quantity"] != 1
        ]):
            result["needs_clarification"] = True

    return result
