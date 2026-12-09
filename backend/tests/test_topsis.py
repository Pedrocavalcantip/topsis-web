from copy import deepcopy
import json
from math import sqrt

import numpy as np
import pytest

from conftest import PUBLISHED_RANKING
from examples import load_example
from topsis import calculate_topsis


def test_all_published_positions(ufpe_result):
    assert [entry.alternative for entry in ufpe_result.ranking] == [
        row["project"] for row in PUBLISHED_RANKING
    ]
    assert [entry.rank for entry in ufpe_result.ranking] == list(range(1, 16))
    assert ufpe_result.status == "ok"
    assert ufpe_result.constant_criteria == ["D"]
    assert not any(entry.tied for entry in ufpe_result.ranking)


@pytest.mark.parametrize("published", PUBLISHED_RANKING, ids=lambda row: row["project"])
def test_each_published_coefficient(ufpe_result, published):
    entry = next(row for row in ufpe_result.ranking if row.alternative == published["project"])
    assert entry.rank == int(published["rank"])
    np.testing.assert_allclose(entry.score, float(published["score"]), atol=0.00001, rtol=0)


def test_didactic_subset_with_independent_hand_calculation(ufpe_result):
    result = calculate_topsis(**load_example("p1-p6-p8").model_dump())
    # Analytic denominators for P1/P6/P8 only, with common unit factors cancelled.
    normalized = [
        [3 / sqrt(43), 1 / sqrt(26), 1 / sqrt(86)],
        [5 / sqrt(43), 3 / sqrt(26), 9 / sqrt(86)],
        [3 / sqrt(43), 4 / sqrt(26), 2 / sqrt(86)],
    ]
    positive = [
        sqrt(4 / 43 + 9 / 26) / 3,
        sqrt(1 / 26 + 64 / 86) / 3,
        sqrt(4 / 43 + 1 / 86) / 3,
    ]
    negative = [
        sqrt(64 / 86) / 3,
        sqrt(4 / 43 + 4 / 26) / 3,
        sqrt(9 / 26 + 49 / 86) / 3,
    ]
    scores = [dn / (dp + dn) for dp, dn in zip(positive, negative)]
    np.testing.assert_allclose(result.normalized_matrix, normalized, atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.distances_positive, positive, atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.distances_negative, negative, atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.scores, scores, atol=1e-15, rtol=0)
    assert [entry.alternative for entry in result.ranking] == ["P8", "P1", "P6"]
    np.testing.assert_allclose(result.weighted_matrix, np.array(normalized) / 3, atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.positive_ideal, [5 / sqrt(43) / 3, 4 / sqrt(26) / 3, 1 / sqrt(86) / 3], atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.negative_ideal, [3 / sqrt(43) / 3, 1 / sqrt(26) / 3, 9 / sqrt(86) / 3], atol=1e-15, rtol=0)
    np.testing.assert_allclose([entry.score for entry in result.ranking],
                               [0.747372742619, 0.565544179484, 0.359643564294], atol=5e-13, rtol=0)
    assert result.zero_columns == []
    assert result.constant_criteria == []
    full_scores = dict(zip(ufpe_result.decision.alternatives, ufpe_result.scores))
    assert all(
        abs(score - full_scores[name]) > 0.01
        for name, score in zip(result.decision.alternatives, result.scores)
    )


def test_all_intermediate_steps_for_mixed_directions(decision_payload):
    result = calculate_topsis(**decision_payload)
    original = np.array([[1, 3], [3, 1], [2, 2]])
    np.testing.assert_allclose(result.normalized_matrix, original / sqrt(14), atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.weighted_matrix, original / (2 * sqrt(14)), atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.positive_ideal, np.array([3, 1]) / (2 * sqrt(14)), atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.negative_ideal, np.array([1, 3]) / (2 * sqrt(14)), atol=1e-15, rtol=0)
    np.testing.assert_allclose(
        result.positive_squared_contributions,
        [[1 / 14, 1 / 14], [0, 0], [1 / 56, 1 / 56]], atol=1e-15, rtol=0,
    )
    np.testing.assert_allclose(
        result.negative_squared_contributions,
        [[0, 0], [1 / 14, 1 / 14], [1 / 56, 1 / 56]], atol=1e-15, rtol=0,
    )
    np.testing.assert_allclose(result.distances_positive, [sqrt(1 / 7), 0, sqrt(1 / 28)], atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.distances_negative, [0, sqrt(1 / 7), sqrt(1 / 28)], atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.scores, [0, 1, 0.5], atol=1e-15, rtol=0)
    assert [entry.alternative for entry in result.ranking] == ["A2", "A3", "A1"]
    assert result.decision.model_dump() == decision_payload


@pytest.mark.parametrize("direction, scores", [("maximize", [0, 1]), ("minimize", [1, 0])])
def test_single_preference_direction(direction, scores):
    result = calculate_topsis(["low", "high"], ["value"], [[1], [3]], [direction], [1])
    assert result.scores == scores


@pytest.mark.parametrize("weights", [[0.8, 0.2], [0.2, 0.8], [1, 0], [0, 1]])
def test_unequal_and_zero_weights(weights):
    result = calculate_topsis(
        ["first", "second"], ["a", "b"], [[1, 3], [3, 1]], ["maximize", "maximize"], weights,
    )
    np.testing.assert_allclose(result.scores, list(reversed(weights)), atol=1e-15, rtol=0)


@pytest.mark.parametrize("constant", [0, 7, -7])
def test_constant_columns_have_no_distance_contribution(decision_payload, constant):
    original_result = calculate_topsis(**decision_payload)
    decision_payload["criteria"].append("constant")
    decision_payload["directions"].append("minimize")
    decision_payload["weights"] = [0.25, 0.25, 0.5]
    for row in decision_payload["matrix"]:
        row.append(constant)
    result = calculate_topsis(**decision_payload)
    np.testing.assert_allclose(result.scores, original_result.scores, atol=1e-15, rtol=0)
    np.testing.assert_array_equal(np.array(result.positive_squared_contributions)[:, 2], 0)
    np.testing.assert_array_equal(np.array(result.negative_squared_contributions)[:, 2], 0)
    assert result.constant_criteria == ["constant"]
    if constant == 0:
        assert result.zero_columns == ["constant"]
        np.testing.assert_array_equal(np.array(result.normalized_matrix)[:, 2], 0)
    else:
        assert result.zero_columns == []


@pytest.mark.parametrize(
    "matrix, weights",
    [([[1, 2], [1, 2]], [0.5, 0.5]), ([[0, 0], [0, 0]], [0.5, 0.5]),
     ([[1, 2]], [0.5, 0.5]), ([[1, 2], [1, 8]], [1, 0])],
    ids=["identical", "all-zero", "single-alternative", "only-active-criterion-constant"],
)
def test_no_differentiation_is_explicit_and_json_safe(matrix, weights):
    result = calculate_topsis(
        [f"P{i}" for i in range(len(matrix))], ["a", "b"], matrix, ["maximize", "minimize"], weights,
    )
    assert result.status == "indistinguishable"
    assert result.scores == [None] * len(matrix)
    assert result.distances_positive == result.distances_negative == [0] * len(matrix)
    assert all(entry.rank == 1 and entry.score is None for entry in result.ranking)
    assert [entry.alternative for entry in result.ranking] == result.decision.alternatives
    assert all(entry.tied == (len(matrix) > 1) for entry in result.ranking)
    assert any("Não existe diferenciação" in warning for warning in result.warnings)
    json.dumps(result.model_dump(), allow_nan=False)


@pytest.mark.parametrize("matrix", [[[2, 2], [2, 2], [1, 1]], [[1, 3], [3, 1], [1, 1]]])
def test_identical_or_distinct_profiles_can_tie_without_artificial_tiebreak(matrix):
    result = calculate_topsis(["B", "A", "C"], ["a", "b"], matrix, ["maximize", "maximize"], [0.5, 0.5])
    assert [entry.alternative for entry in result.ranking] == ["B", "A", "C"]
    assert [entry.rank for entry in result.ranking] == [1, 1, 3]
    assert [entry.tied for entry in result.ranking] == [True, True, False]
    assert result.status == "ok"


@pytest.mark.parametrize("gap, expected_ranks", [(1e-13, [1, 2, 2]), (1e-8, [1, 2, 3])])
def test_tie_tolerance_does_not_round_or_merge_distinct_scores(gap, expected_ranks):
    result = calculate_topsis(["A", "B", "C"], ["x"], [[1], [1 + gap], [2]], ["maximize"], [1])
    assert result.scores[1] > result.scores[0]
    assert [entry.alternative for entry in result.ranking] == ["C", "B", "A"]
    assert [entry.rank for entry in result.ranking] == expected_ranks


def test_tie_group_uses_its_largest_score_not_transitive_chaining():
    result = calculate_topsis(
        ["A", "B", "C", "D"], ["x"],
        [[1], [1 + 0.75e-12], [1 + 1.5e-12], [2]], ["maximize"], [1],
    )
    assert [entry.alternative for entry in result.ranking] == ["D", "C", "B", "A"]
    assert [entry.rank for entry in result.ranking] == [1, 2, 2, 4]


@pytest.mark.parametrize("factor", [1e-300, 1e300])
def test_vector_normalization_remains_stable_for_extreme_finite_scales(decision_payload, factor):
    expected = calculate_topsis(**decision_payload)
    decision_payload["matrix"] = [[value * factor for value in row] for row in decision_payload["matrix"]]
    result = calculate_topsis(**decision_payload)
    np.testing.assert_allclose(result.normalized_matrix, expected.normalized_matrix, atol=1e-15, rtol=0)
    np.testing.assert_allclose(result.scores, expected.scores, atol=1e-15, rtol=0)
    json.dumps(result.model_dump(), allow_nan=False)


def test_negative_finite_values_respect_preference():
    result = calculate_topsis(["A", "B", "C"], ["x"], [[-3], [-2], [-1]], ["maximize"], [1])
    np.testing.assert_allclose(result.scores, [0, 0.5, 1], atol=1e-15, rtol=0)


def test_no_intermediate_rounding():
    result = calculate_topsis(["A", "B", "C"], ["x"], [[0], [1], [3]], ["maximize"], [1])
    assert result.scores[1] == pytest.approx(1 / 3, abs=1e-15, rel=0)
    assert result.scores[1] != round(result.scores[1], 5)
    assert result.normalized_matrix[1][0] == pytest.approx(1 / sqrt(10), abs=1e-15, rel=0)


def test_inputs_are_not_mutated(decision_payload):
    before = deepcopy(decision_payload)
    result = calculate_topsis(**decision_payload)
    result.decision.matrix[0][0] = 999
    assert decision_payload == before


def test_permutations_and_positive_unit_changes_preserve_results(decision_payload):
    original = calculate_topsis(**decision_payload)
    result = calculate_topsis(
        alternatives=list(reversed(decision_payload["alternatives"])),
        criteria=list(reversed(decision_payload["criteria"])),
        matrix=[[row[1] * 1000, row[0] * 0.01] for row in reversed(decision_payload["matrix"])],
        directions=list(reversed(decision_payload["directions"])),
        weights=list(reversed(decision_payload["weights"])),
    )
    np.testing.assert_allclose(result.scores, list(reversed(original.scores)), atol=1e-15, rtol=0)
    assert [entry.alternative for entry in result.ranking] == [
        entry.alternative for entry in original.ranking
    ]


def test_requested_coefficients_belong_to_historical_eight_criterion_subset():
    # Diagnose the reported discrepancy without serving the retired 3 × 8 demo.
    full = load_example("ufpe").model_dump()
    rows = [full["alternatives"].index(name) for name in ["P1", "P6", "P8"]]
    full["matrix"] = [full["matrix"][i] for i in rows]
    full["alternatives"] = ["P1", "P6", "P8"]
    result = calculate_topsis(**full)
    np.testing.assert_allclose([entry.score for entry in result.ranking],
                               [0.738859568446, 0.510692877112, 0.372982582448], atol=5e-13, rtol=0)


@pytest.mark.parametrize('weight', [3e-162, 3e-200, 3e-300])
def test_relative_contributions_scale_before_squaring(weight):
    result = calculate_topsis(
        ['A', 'B'], ['x', 'y', 'constant'], [[0, 0, 1], [1, 1, 1]],
        ['maximize'] * 3, [weight, weight / 3, 1],
    )
    np.testing.assert_allclose(result.positive_relative_contributions[0], [.9, .1, 0], atol=2e-16, rtol=0)
    np.testing.assert_allclose(result.negative_relative_contributions[1], [.9, .1, 0], atol=2e-16, rtol=0)
    assert result.positive_relative_contributions[1] is None
    assert result.negative_relative_contributions[0] is None
    assert result.scores == [0, 1]
    json.dumps(result.model_dump(), allow_nan=False)


def test_relative_contributions_match_classical_terms_for_usual_inputs(decision_payload):
    result = calculate_topsis(**decision_payload)
    for terms, fractions in [(result.positive_squared_contributions, result.positive_relative_contributions),
                             (result.negative_squared_contributions, result.negative_relative_contributions)]:
        for row, parts in zip(terms, fractions):
            if sum(row) == 0:
                assert parts is None
            else:
                np.testing.assert_allclose(parts, np.array(row) / sum(row), atol=2e-16, rtol=0)


def test_defined_tiny_distances_preserve_one_third():
    result = calculate_topsis(['A', 'B', 'C'], ['x', 'constant'],
                             [[0, 1], [1, 1], [3, 1]], ['maximize'] * 2, [1e-300, 1])
    assert result.scores[1] == pytest.approx(1 / 3, abs=1e-15, rel=0)
    assert result.distances_positive[1] > 0
    assert result.distances_negative[1] > 0


@pytest.mark.parametrize('weight', [1e-323, np.nextafter(0., 1.), np.nextafter(np.finfo(float).tiny, 0.)])
def test_subnormal_weights_are_explicitly_rejected_without_mutation(weight):
    from pydantic import ValidationError
    weights = [float(weight), 1]
    with pytest.raises(ValidationError, match='Pesos subnormais'):
        calculate_topsis(['A', 'B', 'C'], ['x', 'constant'],
                         [[0, 1], [1, 1], [3, 1]], ['maximize'] * 2, weights)
    assert weights == [float(weight), 1]


def test_smallest_normal_weight_and_zero_are_supported():
    result = calculate_topsis(['A', 'B', 'C'], ['x', 'constant', 'ignored'],
                             [[0, 1, 7], [1, 1, 8], [3, 1, 9]], ['maximize'] * 3,
                             [float(np.finfo(float).tiny), 1, 0])
    assert result.scores[1] == pytest.approx(1 / 3, abs=1e-15, rel=0)
