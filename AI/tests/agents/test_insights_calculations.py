
from app.agents.insights.calculations import build_insights_facts, deterministic_fallback


def test_builds_revenue_totals_and_change_percentage():
    facts = build_insights_facts(
        category_data={"categories": []},
        top_data={"products": []},
        revenue_data={
            "daily": [
                {
                    "period": "1 Nov",
                    "selectedPeriodRevenue": 600,
                    "previousPeriodRevenue": 400,
                },
                {
                    "period": "2 Nov",
                    "selectedPeriodRevenue": 400,
                    "previousPeriodRevenue": 400,
                },
            ]
        },
        slow_data={"products": []},
    )

    assert facts["revenue"]["available"] is True
    assert facts["revenue"]["current_period"] == 1000
    assert facts["revenue"]["previous_period"] == 800
    assert facts["revenue"]["change_percent"] == 25


def test_zero_previous_revenue_has_no_percentage():
    facts = build_insights_facts(
        category_data={},
        top_data={},
        revenue_data={
            "daily": [
                {
                    "period": "1 Nov",
                    "selectedPeriodRevenue": 500,
                    "previousPeriodRevenue": 0,
                }
            ]
        },
        slow_data={},
    )

    assert facts["revenue"]["available"] is True
    assert facts["revenue"]["current_period"] == 500
    assert facts["revenue"]["previous_period"] == 0
    assert facts["revenue"]["change_percent"] is None


def test_missing_daily_revenue_is_unavailable():
    facts = build_insights_facts(
        category_data={},
        top_data={},
        revenue_data={},
        slow_data={},
    )

    assert facts["revenue"]["available"] is False
    assert facts["revenue"]["current_period"] is None
    assert facts["revenue"]["previous_period"] is None


def test_invalid_or_non_finite_revenue_is_not_used():
    facts = build_insights_facts(
        category_data={},
        top_data={},
        revenue_data={
            "daily": [
                {
                    "period": "1 Nov",
                    "selectedPeriodRevenue": float("nan"),
                    "previousPeriodRevenue": 100,
                }
            ]
        },
        slow_data={},
    )

    assert facts["revenue"]["available"] is False


def test_other_analytics_data_is_preserved():
    categories = [{"category": "Snacks", "revenue": 1000}]
    top_products = [{"productName": "Biscuits", "revenue": 700}]
    slow_products = [{"productName": "Juice", "unitsSold": 0}]

    facts = build_insights_facts(
        category_data={"categories": categories},
        top_data={"products": top_products},
        revenue_data={"daily": []},
        slow_data={"products": slow_products},
    )

    assert facts["categories"] == categories
    assert facts["top_products"] == top_products
    assert facts["slow_movers"] == slow_products

def test_question_fallback_answers_top_products():
    from app.agents.insights.calculations import deterministic_fallback

    facts = {
        "revenue": {"available": False},
        "categories": [],
        "top_products": [
            {"productName": "Biscuits", "revenue": 700},
            {"productName": "Juice", "revenue": 500},
        ],
        "slow_movers": [],
    }

    result = deterministic_fallback(
        facts, "last30", mode="question",
        question="Which products generated the most revenue?",
    )

    assert "Biscuits" in result["summary"]
    assert "Juice" in result["summary"]
    assert result["insights"] == []

def test_question_fallback_does_not_invent_missing_revenue():
    from app.agents.insights.calculations import deterministic_fallback

    result = deterministic_fallback(
        {"revenue": {"available": False}, "categories": [],
         "top_products": [], "slow_movers": []},
        "last30",
        mode="question",
        question="What was my revenue?",
    )

    assert "unavailable" in result["summary"].lower()
    assert "last30" not in result["summary"]

def test_fallback_names_the_period_in_words_not_as_a_code():
    facts = {"revenue": {"available": False, "current_period": None, "previous_period": None, "change_percent": None}}
    for period, words in [
        ("last7", "the last 7 days"),
        ("last30", "the last 30 days"),
        ("last90", "the last 90 days"),
        ("thisMonth", "this month"),
    ]:
        summary = deterministic_fallback(facts, period)["summary"]
        assert words in summary
        assert period not in summary

QUESTION_FACTS = {
    "revenue": {"available": True, "current_period": 1000, "previous_period": 800, "change_percent": 25},
    "categories": [{"category": "Baby Care", "revenue": 1050}],
    "top_products": [
        {"productName": "Stapler", "category": "Office", "unitsSold": 5, "revenue": 455},
        {"productName": "Pen", "category": "Office", "unitsSold": 40, "revenue": 200},
    ],
    "slow_movers": [],
}


def test_product_listing_question_is_not_answered_with_categories():
    question = (
        "List the top 10 individual products by revenue for this month. For each product, "
        "provide its product name, category, units sold, and revenue. Do not provide category-wise totals."
    )
    summary = deterministic_fallback(QUESTION_FACTS, "thisMonth", "question", question)["summary"]
    assert "Stapler (Office, 5 units, ₹455.00)" in summary
    assert "Pen (Office, 40 units, ₹200.00)" in summary
    assert "Baby Care" not in summary


def test_category_question_still_gets_categories():
    summary = deterministic_fallback(
        QUESTION_FACTS, "last30", "question", "Which category earned the most?"
    )["summary"]
    assert "Baby Care" in summary
