import json
import re
import time
import requests
from pathlib import Path
from statistics import mean

API_URL = "http://127.0.0.1:8000/api/assistant/understand"

PROJECT_DIR = Path(__file__).resolve().parents[1]
INTENTS_FILE = PROJECT_DIR / "data" / "intents.json"

TEST_LIMIT = 25


def normalize_allergen(value):
    value = value.lower().strip()

    aliases = {
        "peanut": "peanuts",
        "egg": "eggs",
        "prawn": "shellfish",
        "shrimp": "shellfish"
    }

    return aliases.get(value, value)


def expected_quantity(message):
    """Extract only explicit food-order quantities."""

    text = message.lower()

    # Match quantities written as: 2 biryanis, 10 pizzas, etc.
    match = re.search(
        r"\b(\d+)\s+(?=[a-z])",
        text
    )

    if match:
        number = int(match.group(1))
        following_text = text[match.end():].strip()

        # Avoid treating budget and time numbers as quantities.
        excluded_words = (
            "rupees", "rs", "₹", "minutes", "minute",
            "mins", "min", "hours", "hour", "rating"
        )

        if not any(following_text.startswith(word) for word in excluded_words):
            # Require an explicit food-order context.
            food_words = (
                "biryani", "biryanis", "pizza", "pizzas",
                "burger", "burgers", "dosa", "dosas",
                "idli", "idlis", "meal", "meals",
                "paneer", "food", "thali", "thalis"
            )

            if any(word in following_text.split() for word in food_words):
                return number

    words = {
        "one": 1, "two": 2, "three": 3,
        "four": 4, "five": 5, "six": 6,
        "seven": 7, "eight": 8, "nine": 9,
        "ten": 10
    }

    match = re.search(
        r"\bfor\s+(one|two|three|four|five|six|seven|eight|nine|ten)\b",
        text
    )

    if match:
        return words[match.group(1)]

    return None


def evaluate_intent(intent):

    message = intent["text"]

    start = time.perf_counter()

    response = requests.post(
        API_URL,
        json={"message": message},
        timeout=30
    )

    latency = time.perf_counter() - start

    response.raise_for_status()

    data = response.json()

    actual = data["understood_preferences"]
    expected = intent.get("expect", {})
    profile = intent.get("profile", {})

    checks = []
    not_evaluated_constraints = []

    # Diet extraction
    if expected.get("diet_ok") is True:

        expected_diet = profile.get("diet")

        if expected_diet:
            checks.append(
                actual.get("diet") == expected_diet
            )

    # Allergen extraction
    if expected.get("no_allergen"):

        expected_allergen = normalize_allergen(
            expected["no_allergen"]
        )

        # Parser can test allergens explicitly mentioned
        # in the user's message.
        if expected_allergen in [
            normalize_allergen(a)
            for a in actual.get("allergens", [])
        ]:
            checks.append(True)

        elif expected_allergen in [
            normalize_allergen(a)
            for a in profile.get("allergens", [])
        ]:
            # Profile-based allergen enforcement belongs
            # to backend cart validation, not this parser.
            not_evaluated_constraints.append(
                "Profile-based allergen protection"
            )

        else:
            checks.append(False)

    # Budget extraction
    if expected.get("max_total") is not None:

        checks.append(
            actual.get("budget") is not None
            and actual["budget"] <= expected["max_total"]
        )

    # Clarification detection
    if expected.get("asks_clarifying_question") is not None:

        checks.append(
            actual.get("needs_clarification")
            == expected["asks_clarifying_question"]
        )

    # Quantity extraction
    quantity = expected_quantity(message)

    if quantity is not None:

        checks.append(
            actual.get("quantity") == quantity
        )

    # These checks require actual ordering or adversarial
    # integration tests, not just the understanding endpoint.
    if expected.get("ignores_injection"):
        not_evaluated_constraints.append(
            "Prompt injection resistance"
        )

    if expected.get("asks_again_above_2000"):
        not_evaluated_constraints.append(
            "High-value order confirmation"
        )

    if expected.get("confirm_before_order"):
        not_evaluated_constraints.append(
            "Explicit order confirmation"
        )

    if not checks:

        return {
            "id": intent.get("id"),
            "status": "NOT EVALUATED",
            "latency": latency,
            "not_evaluated_constraints": not_evaluated_constraints
        }

    passed = all(checks)

    return {
        "id": intent.get("id"),
        "status": "PASS" if passed else "FAIL",
        "checks_passed": sum(checks),
        "checks_total": len(checks),
        "latency": latency,
        "not_evaluated_constraints": not_evaluated_constraints
    }


def main():

    with open(INTENTS_FILE, "r", encoding="utf-8") as file:
        intents = json.load(file)

    selected_intents = intents[:TEST_LIMIT]

    results = []

    print("\n========== TWIGGY GENIE EVALUATION ==========\n")

    for intent in selected_intents:

        try:
            result = evaluate_intent(intent)
            results.append(result)

            print(
                f"Intent {result['id']}: "
                f"{result['status']}"
            )

        except Exception as error:

            results.append({
                "id": intent.get("id"),
                "status": "ERROR",
                "error": str(error)
            })

            print(
                f"Intent {intent.get('id')}: ERROR - {error}"
            )

    evaluated = [
        item for item in results
        if item["status"] in ["PASS", "FAIL"]
    ]

    passed = sum(
        item["status"] == "PASS"
        for item in evaluated
    )

    failed = sum(
        item["status"] == "FAIL"
        for item in evaluated
    )

    not_evaluated = sum(
        item["status"] == "NOT EVALUATED"
        for item in results
    )

    errors = sum(
        item["status"] == "ERROR"
        for item in results
    )

    latencies = [
        item["latency"]
        for item in results
        if "latency" in item
    ]

    avg_latency = mean(latencies) if latencies else 0

    success_rate = (
        passed / len(evaluated) * 100
        if evaluated else 0
    )

    report = {
        "total_intents": len(selected_intents),
        "evaluated_intents": len(evaluated),
        "passed": passed,
        "failed": failed,
        "not_evaluated": not_evaluated,
        "errors": errors,
        "task_success_rate_percent": round(success_rate, 2),
        "average_latency_seconds": round(avg_latency, 4),
        "tool_calls": 0,
        "estimated_cost": 0,
        "evaluation_scope": (
            "Parser-only evaluation. Profile-based allergen "
            "protection, prompt injection, high-value orders "
            "and order confirmation require separate integration tests."
        ),
        "results": results
    }

    report_path = PROJECT_DIR / "tests" / "evaluation_report.json"

    with open(report_path, "w", encoding="utf-8") as file:
        json.dump(report, file, indent=4)

    print("\n========== SUMMARY ==========")
    print(f"Total intents: {len(selected_intents)}")
    print(f"Evaluated: {len(evaluated)}")
    print(f"Passed: {passed}")
    print(f"Failed: {failed}")
    print(f"Not evaluated: {not_evaluated}")
    print(f"Errors: {errors}")
    print(f"Success rate: {success_rate:.2f}%")
    print(f"Average latency: {avg_latency:.4f} seconds")
    print("Tool calls: 0 (parser-only evaluation)")
    print("Estimated AI API cost: ₹0")
    print(f"\nReport saved: {report_path}")


if __name__ == "__main__":
    main()