import pytest

from ai_service.triage.predictor import TriagePredictor, rewrite_synonyms


def test_rewrite_knee_synonym():
    assert rewrite_synonyms("Tôi bị đau đầu gối") == "Tôi bị đau khớp gối"
    assert rewrite_synonyms("đau đầu dữ dội") == "đau đầu dữ dội"


@pytest.mark.parametrize("text", ["đau đầu gối", "Tôi bị đau đầu gối, giờ tôi phải làm sao đây", "dau dau goi"])
def test_knee_pain_is_not_neurology(text):
    assert TriagePredictor().predict(text)["predictions"][0]["specialty_key"] == "musculoskeletal"
