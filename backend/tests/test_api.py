import csv
import json

import numpy as np
import pytest

from conftest import DATA_DIRECTORY, PUBLISHED_RANKING
from models import TopsisRequest, TopsisResult


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.parametrize(
    "example_id, filename, count",
    [("ufpe", "ufpe_matrix.csv", 15), ("p1-p6-p8", "ufpe_p1_p6_p8.csv", 3)],
)
def test_examples_match_original_fixtures_and_are_ready_for_calculation(
    client, example_id, filename, count, monkeypatch, tmp_path,
):
    # Serverless execution must not depend on the process working directory.
    monkeypatch.chdir(tmp_path)
    response = client.get(f"/exemplos/{example_id}")
    assert response.status_code == 200
    payload = response.json()
    validated = TopsisRequest(**payload)
    with (DATA_DIRECTORY / "original" / filename).open(encoding="utf-8", newline="") as handle:
        original = list(csv.DictReader(handle))
    assert len(validated.alternatives) == count
    assert validated.alternatives == [row["project"] for row in original]
    criteria = list("ABCDEFGH") if example_id == "ufpe" else list("ABH")
    assert validated.criteria == criteria
    assert validated.directions == (["maximize"] * 5 + ["minimize"] * 3 if example_id == "ufpe"
                                    else ["maximize", "maximize", "minimize"])
    assert validated.weights == [1 / len(criteria)] * len(criteria)
    assert validated.matrix == [[float(row[c]) for c in criteria] for row in original]
    result = client.post("/topsis", json=payload)
    assert result.status_code == 200
    ranking = TopsisResult(**result.json()).ranking
    expected = [row["project"] for row in PUBLISHED_RANKING] if example_id == "ufpe" else ["P8", "P1", "P6"]
    assert [entry.alternative for entry in ranking] == expected
    if example_id == "p1-p6-p8":
        np.testing.assert_allclose([entry.score for entry in ranking],
                                   [0.747372742619, 0.565544179484, 0.359643564294], atol=5e-13, rtol=0)


def test_unknown_example_is_a_documented_404(client):
    response = client.get("/exemplos/not-found")
    assert response.status_code == 404
    assert "ufpe" in response.json()["detail"]


def test_calculation_response_contains_all_intermediate_outputs(client, decision_payload):
    response = client.post("/topsis", json=decision_payload)
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/json"
    body = response.json()
    result = TopsisResult(**body)
    assert result.decision.model_dump() == decision_payload
    assert result.status == "ok"
    for field in [
        "normalized_matrix", "weighted_matrix",
        "positive_squared_contributions", "negative_squared_contributions",
    ]:
        assert np.array(body[field]).shape == (3, 2)
    for field in ["positive_ideal", "negative_ideal"]:
        assert len(body[field]) == 2
    for field in ["distances_positive", "distances_negative", "scores"]:
        assert len(body[field]) == 3
    np.testing.assert_allclose(result.scores, [0, 1, 0.5], atol=1e-15, rtol=0)
    assert [row.alternative for row in result.ranking] == ["A2", "A3", "A1"]
    json.dumps(body, allow_nan=False)


def test_degenerate_calculation_returns_explicit_nulls_not_non_finite_json(client, decision_payload):
    decision_payload["matrix"] = [[0, 0]] * 3
    response = client.post("/topsis", json=decision_payload)
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "indistinguishable"
    assert body["scores"] == [None] * 3
    assert [entry["rank"] for entry in body["ranking"]] == [1, 1, 1]
    assert body["warnings"]
    json.dumps(body, allow_nan=False)


@pytest.mark.parametrize("value", [None, "1", True, float("nan"), float("inf"), -float("inf")])
def test_invalid_cells_return_serializable_422_with_cell_location(client, decision_payload, value):
    decision_payload["matrix"][1][0] = value
    response = client.post(
        "/topsis", content=json.dumps(decision_payload), headers={"Content-Type": "application/json"},
    )
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert detail[0]["loc"] == ["body", "matrix", 1, 0]
    assert detail[0]["msg"]
    json.dumps(response.json(), allow_nan=False)


@pytest.mark.parametrize("value", [None, float("nan"), float("inf"), -float("inf"), -1])
def test_invalid_weights_return_422_without_serialization_errors(client, decision_payload, value):
    decision_payload["weights"][0] = value
    response = client.post(
        "/topsis", content=json.dumps(decision_payload), headers={"Content-Type": "application/json"},
    )
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "weights", 0]
    json.dumps(response.json(), allow_nan=False)


@pytest.mark.parametrize(
    "field, value",
    [("matrix", []), ("weights", [0.1, 0.1]), ("directions", ["max", "minimize"]),
     ("alternatives", ["A", "A", "C"]), ("criteria", ["a", "a"]), ("matrix", [[1, 2]])],
)
def test_invalid_decision_structures_return_422(client, decision_payload, field, value):
    decision_payload[field] = value
    response = client.post("/topsis", json=decision_payload)
    assert response.status_code == 422
    assert response.json()["detail"]


def test_malformed_json_returns_422(client):
    response = client.post("/topsis", content="{", headers={"Content-Type": "application/json"})
    assert response.status_code == 422


def test_finite_json_number_overflow_is_rejected(client, decision_payload):
    raw = json.dumps(decision_payload).replace('"matrix": [[1,', '"matrix": [[1e999,')
    response = client.post("/topsis", content=raw, headers={"Content-Type": "application/json"})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "matrix", 0, 0]


def test_openapi_exposes_typed_request_and_response_contracts(client):
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    operation = schema["paths"]["/topsis"]["post"]
    request_schema = operation["requestBody"]["content"]["application/json"]["schema"]
    response_schema = operation["responses"]["200"]["content"]["application/json"]["schema"]
    assert request_schema["$ref"].endswith("/TopsisRequest")
    assert response_schema["$ref"].endswith("/TopsisResult")
    assert "422" in operation["responses"]
    example_operation = schema["paths"]["/exemplos/{id}"]["get"]
    example_schema = example_operation["responses"]["200"]["content"]["application/json"]["schema"]
    assert example_schema["$ref"].endswith("/TopsisRequest")
    assert "404" in example_operation["responses"]
    assert set(schema["paths"]) == {
        "/health", "/topsis", "/exemplos/{id}", "/csv/validar", "/pesos/ordenacao",
        "/sensibilidade", "/exportar/pdf",
    }
    assert "application/pdf" in schema["paths"]["/exportar/pdf"]["post"]["responses"]["200"]["content"]


def test_didactic_fixture_is_exact_projection_of_full_study(client):
    full = client.get("/exemplos/ufpe").json()
    demo = client.get("/exemplos/p1-p6-p8").json()
    assert demo["alternatives"] == ["P1", "P6", "P8"]
    assert demo["criteria"] == ["A", "B", "H"]
    assert demo["matrix"] == [[3, 1, 10000], [5, 3, 90000], [3, 4, 20000]]
    assert demo["matrix"] == [
        [full["matrix"][full["alternatives"].index(project)][full["criteria"].index(criterion)]
         for criterion in demo["criteria"]]
        for project in demo["alternatives"]
    ]


@pytest.mark.parametrize('route', ['/topsis', '/sensibilidade', '/exportar/pdf'])
def test_subnormal_weight_is_a_clear_422_on_all_calculation_routes(client, decision_payload, route):
    decision_payload['weights'] = [1e-323, 1]
    payload = decision_payload if route == '/topsis' else {'decision': decision_payload}
    response = client.post(route, json=payload)
    assert response.status_code == 422
    assert 'Pesos subnormais' in response.text
    assert 'Os pesos não foram alterados' in response.text


def test_simulation_rejects_generated_subnormal_weights(client, decision_payload):
    decision_payload['weights'] = [float(np.finfo(float).tiny), 1]
    response = client.post('/sensibilidade', json={'decision': decision_payload, 'seed': 42, 'count': 100})
    assert response.status_code == 422
    assert 'Pesos subnormais' in response.text
