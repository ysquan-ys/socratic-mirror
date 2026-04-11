def detect_phase(history: list[dict], previous_phase: float) -> float:
    if not history:
        return previous_phase

    user_turns = len([m for m in history if m["role"] == "user"])
    base = min(user_turns / 16, 0.6)

    latest_user_msgs = [m for m in history if m["role"] == "user"]
    latest = latest_user_msgs[-1]["content"] if latest_user_msgs else ""
    signals = 0.0

    insight_words = [
        "原来", "其实", "我明白了", "一直是", "从来就是",
        "actually", "I realize", "it was never about", "all along",
    ]
    if any(w in latest for w in insight_words):
        signals += 0.15

    confirm_words = ["是的", "对", "没错", "确实", "yes", "exactly", "right"]
    if any(w in latest.lower() for w in confirm_words):
        signals += 0.10

    if len(latest) < 30 and user_turns > 6:
        signals += 0.10

    computed = min(base + signals, 1.0)
    return max(previous_phase, computed)