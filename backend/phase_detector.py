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
        "我发现", "我意识到", "本质上", "根本是", "说到底",
        "actually", "I realize", "it was never about", "all along",
        "I see now", "I understand", "it's really about", "the truth is",
    ]
    if any(w in latest for w in insight_words):
        signals += 0.20

    confirm_words = ["是的", "对", "没错", "确实", "嗯", "yes", "exactly", "right", "indeed"]
    if any(w in latest.lower() for w in confirm_words):
        signals += 0.10

    # Short reflective responses in later turns suggest clarity
    if len(latest) < 30 and user_turns > 4:
        signals += 0.10

    # Cumulative insight: count insight words across ALL user messages
    all_user_text = " ".join(m["content"] for m in history if m["role"] == "user")
    insight_count = sum(1 for w in insight_words if w in all_user_text)
    if insight_count >= 2:
        signals += 0.10

    computed = min(base + signals, 1.0)
    return max(previous_phase, computed)