import pytest
from pydantic import ValidationError

from models import TopsisRequest
from topsis import calculate_topsis


@pytest.mark.parametrize("field", ["alternatives", "criteria", "matrix", "directions", "weights"])
def test_required_fields(decision_payload, field):
    del decision_payload[field]
    with pytest.raises(ValidationError):
        TopsisRequest(**decision_payload)


@pytest.mark.parametrize("value", [None, []])
@pytest.mark.parametrize("field", ["alternatives", "criteria", "matrix", "directions", "weights"])
def test_empty_or_null_inputs(decision_payload, field, value):
    decision_payload[field] = value
    with pytest.raises(ValidationError):
        calculate_topsis(**decision_payload)


@pytest.mark.parametrize(
    "field, value",
    [("matrix", [[1, 2]]), ("matrix", [[1, 2], [3], [4, 5]]),
     ("matrix", [[1, 2], [], [4, 5]]), ("matrix", [[1, 2, 3]] * 3),
     ("weights", [1]), ("weights", [0.3, 0.3, 0.4]),
     ("directions", ["maximize"]), ("directions", ["maximize"] * 3)],
)
def test_incompatible_dimensions(decision_payload, field, value):
    decision_payload[field] = value
    with pytest.raises(ValidationError):
        calculate_topsis(**decision_payload)


@pytest.mark.parametrize(
    "value", [None, float("nan"), float("inf"), -float("inf"), "", "1", True, {}, []],
)
@pytest.mark.parametrize("field", ["matrix", "weights"])
def test_non_numeric_non_finite_or_missing_numbers(decision_payload, field, value):
    if field == "matrix":
        decision_payload[field][0][0] = value
    else:
        decision_payload[field][0] = value
    with pytest.raises(ValidationError) as error:
        calculate_topsis(**decision_payload)
    assert error.value.errors()[0]["loc"][0] == field


@pytest.mark.parametrize("weights", [[-0.1, 1.1], [0, 0], [0.4, 0.5], [0.6, 0.5], [0.5, 0.500000002], [1e308, 1e308]])
def test_invalid_weights(decision_payload, weights):
    decision_payload["weights"] = weights
    with pytest.raises(ValidationError):
        calculate_topsis(**decision_payload)


@pytest.mark.parametrize("weights", [[0.5, 0.5000000005], [0.5, 0.4999999995]])
def test_weight_sum_tolerance_without_silent_renormalization(decision_payload, weights):
    decision_payload["weights"] = weights
    result = calculate_topsis(**decision_payload)
    assert result.decision.weights == weights


@pytest.mark.parametrize("direction", ["max", "MINIMIZE", "", None, 1])
def test_invalid_direction(decision_payload, direction):
    decision_payload["directions"][0] = direction
    with pytest.raises(ValidationError):
        calculate_topsis(**decision_payload)


@pytest.mark.parametrize("field", ["alternatives", "criteria"])
@pytest.mark.parametrize("identifiers", [["same", "same"], [" same ", "same"], ["", "valid"], ["  ", "valid"], [1, "valid"]])
def test_invalid_or_duplicate_identifiers(decision_payload, field, identifiers):
    decision_payload[field] = identifiers
    with pytest.raises(ValidationError) as error:
        calculate_topsis(**decision_payload)
    assert error.value.errors()[0]["loc"][0] == field


def test_unrecognized_fields_are_rejected(decision_payload):
    decision_payload["normalization"] = "min-max"
    with pytest.raises(ValidationError):
        TopsisRequest(**decision_payload)
