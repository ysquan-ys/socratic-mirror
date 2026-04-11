from backend.prompt_builder import build_system_prompt


def test_exploring_phase():
    prompt = build_system_prompt(0.1)
    assert "NEVER give answers" in prompt
    assert "exploring" in prompt.lower()
    assert "feeling" in prompt.lower()


def test_deepening_phase():
    prompt = build_system_prompt(0.5)
    assert "NEVER give answers" in prompt
    assert "deepening" in prompt.lower()
    assert "contradiction" in prompt.lower()


def test_clarity_phase():
    prompt = build_system_prompt(0.8)
    assert "NEVER give answers" in prompt
    assert "clarity" in prompt.lower()
    assert "mirror" in prompt.lower()


def test_arrived_phase():
    prompt = build_system_prompt(0.95)
    assert "arrived" in prompt.lower()
    assert "acknowledgment" in prompt.lower() or "confirm" in prompt.lower()


def test_always_contains_forbidden_rules():
    for phase in [0.0, 0.3, 0.5, 0.7, 0.9, 1.0]:
        prompt = build_system_prompt(phase)
        assert "FORBIDDEN" in prompt
        assert "advice" in prompt.lower()


def test_always_contains_language_instruction():
    for phase in [0.0, 0.5, 1.0]:
        prompt = build_system_prompt(phase)
        assert "same language" in prompt.lower()