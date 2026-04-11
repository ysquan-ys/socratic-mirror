from backend.phase_detector import detect_phase


def test_empty_history_returns_zero():
    assert detect_phase([], 0.0) == 0.0


def test_single_turn_low_phase():
    history = [{"role": "user", "content": "I don't know what to do"}]
    result = detect_phase(history, 0.0)
    assert 0.0 < result < 0.2


def test_many_turns_increases_phase():
    history = []
    for i in range(10):
        history.append({"role": "user", "content": f"Thought {i}"})
        history.append({"role": "assistant", "content": f"Question {i}?"})
    result = detect_phase(history, 0.0)
    assert result >= 0.3


def test_insight_words_boost_chinese():
    history = [
        {"role": "user", "content": "我很迷茫"},
        {"role": "assistant", "content": "什么让你迷茫？"},
        {"role": "user", "content": "原来一直是我自己在害怕"},
    ]
    result = detect_phase(history, 0.0)
    assert result >= 0.2


def test_insight_words_boost_english():
    history = [
        {"role": "user", "content": "I feel stuck"},
        {"role": "assistant", "content": "What does stuck feel like?"},
        {"role": "user", "content": "I realize it was never about the job"},
    ]
    result = detect_phase(history, 0.0)
    assert result >= 0.2


def test_confirmation_words_boost():
    history = [
        {"role": "user", "content": "Something something"},
        {"role": "assistant", "content": "Question?"},
        {"role": "user", "content": "是的，没错"},
    ]
    result = detect_phase(history, 0.0)
    assert result >= 0.15


def test_short_response_late_game_boost():
    history = []
    for i in range(8):
        history.append({"role": "user", "content": f"Longer thought about topic {i} and reflection"})
        history.append({"role": "assistant", "content": f"Question {i}?"})
    history.append({"role": "user", "content": "Yes."})
    result = detect_phase(history, 0.0)
    assert result >= 0.4


def test_monotonic_never_decreases():
    history = [{"role": "user", "content": "I realize everything now"}]
    high = detect_phase(history, 0.0)
    history2 = [
        {"role": "user", "content": "I realize everything now"},
        {"role": "assistant", "content": "Tell me more?"},
        {"role": "user", "content": "Wait I'm confused again, nothing makes sense"},
    ]
    result = detect_phase(history2, high)
    assert result >= high


def test_phase_capped_at_one():
    history = []
    for i in range(20):
        history.append({"role": "user", "content": "原来其实我明白了 yes exactly"})
        history.append({"role": "assistant", "content": "Question?"})
    result = detect_phase(history, 0.0)
    assert result <= 1.0