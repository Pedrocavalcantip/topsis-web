from fractions import Fraction
from math import fsum

import pytest

from decision_csv import CsvIssues, parse_decision_csv
from models import TopsisRequest
from scenarios import SimulationRequest, roc_weights, simulate
from topsis import calculate_topsis


@pytest.mark.parametrize("size", [1, 2, 3, 8, 125])
def test_roc_matches_rank_formula_and_weight_sum(size):
    expected = [sum(Fraction(1, size * k) for k in range(rank, size + 1)) for rank in range(1, size + 1)]
    weights = roc_weights(size)
    assert weights == pytest.approx([float(value) for value in expected], abs=1e-15, rel=0)
    assert fsum(weights) == pytest.approx(1, abs=1e-15, rel=0)
    assert all(a > b > 0 for a, b in zip(weights, weights[1:]))


def test_roc_api_preserves_order_and_rejects_duplicates(client):
    response = client.post("/pesos/ordenacao", json={"order": ["C", "A", "B"]})
    assert response.status_code == 200
    assert response.json()["order"] == ["C", "A", "B"]
    assert response.json()["weights"] == pytest.approx([11 / 18, 5 / 18, 1 / 9])
    for invalid in [[], ["C", " C "], [""]]:
        assert client.post("/pesos/ordenacao", json={"order": invalid}).status_code == 422


@pytest.mark.parametrize("text", [
    '\ufeffAlternativa;"Preço, total [R$] (min)";"Valor; final (max)"\r\n"A ""1""";1,25;-2,5e1\r\n',
    'project,"Preço, total [R$] (min)","Valor; final (max)"\n"A ""1""",1.25,-2.5e1\n',
])
def test_csv_delimiters_quotes_and_header_metadata(text):
    parsed = parse_decision_csv(text)
    assert parsed.alternatives == ['A "1"']
    assert parsed.matrix == [[1.25, -25]]
    assert [(c.name, c.unit, c.direction) for c in parsed.criteria] == [
        ("Preço, total", "R$", "minimize"), ("Valor; final", None, "maximize"),
    ]


def test_csv_api_reports_all_bad_cells_and_row_lengths(client):
    response = client.post("/csv/validar", json={
        "text": "Alternativa;Critério;Critério\nAlfa;;NaN\nAlfa;1\nBeta;2;3;4",
    })
    assert response.status_code == 422
    locations = [issue["loc"][0] for issue in response.json()["detail"]]
    assert locations == [
        "Linha 1, coluna 3", "Linha 2, coluna 2", "Linha 2, coluna 3",
        "Linha 3, coluna 1", "Linha 3, coluna 3", "Linha 4, coluna 4",
    ]


def test_csv_multiline_tracks_physical_rows_and_rejects_open_quotes():
    with pytest.raises(CsvIssues) as error:
        parse_decision_csv('Alternativa;C\n"duas\nlinhas";1\nBeta;infinito\n"aberto')
    assert [entry["loc"][0] for entry in error.value.issues] == ["Linha 4, coluna 2", "Linha 5"]


def test_csv_api_imports_a_valid_text(client):
    response = client.post("/csv/validar", json={"text": "Alternativa;Custo (min)\nX;1,25\nY;-2,4"})
    assert response.status_code == 200
    assert response.json()["matrix"] == [[1.25], [-2.4]]


def test_simulation_replays_weights_and_actual_topsis_ranks(decision_payload):
    request = SimulationRequest(decision=TopsisRequest(**decision_payload), count=15, seed=213, variation=0.4)
    simulation = simulate(request)
    assert simulation == simulate(request)
    assert simulation.weights != simulate(request.model_copy(update={"seed": 214})).weights
    assert len(set(map(tuple, simulation.weights))) > 1
    counts = {name: {} for name in decision_payload["alternatives"]}
    for weight in simulation.weights:
        assert fsum(weight) == pytest.approx(1, abs=1e-15, rel=0)
        result = calculate_topsis(**{**decision_payload, "weights": weight})
        for entry in result.ranking:
            by_rank = counts[entry.alternative]
            by_rank[entry.rank] = by_rank.get(entry.rank, 0) + 1
    assert {row.alternative: row.positions for row in simulation.frequencies} == counts


def test_simulation_counts_ties_and_preserves_zero_weight(client, decision_payload):
    decision_payload.update(matrix=[[1, 3], [1, 1], [2, 2]], weights=[1, 0])
    response = client.post("/sensibilidade", json={"decision": decision_payload, "count": 5, "variation": 1})
    assert response.status_code == 200
    result = response.json()
    assert result["weights"] == [[1, 0]] * 5
    assert result["indistinguishable"] == 0
    assert [row["positions"] for row in result["frequencies"]] == [{"2": 5}, {"2": 5}, {"1": 5}]


def test_simulation_separates_indistinguishable_scenarios(client, decision_payload):
    decision_payload["matrix"] = [[7, -1]] * 3
    response = client.post("/sensibilidade", json={"decision": decision_payload, "count": 6, "variation": 0})
    assert response.status_code == 200
    result = response.json()
    assert result["weights"] == [decision_payload["weights"]] * 6
    assert result["indistinguishable"] == 6
    assert all(not row["positions"] for row in result["frequencies"])


@pytest.mark.parametrize("invalid", [{"count": 0}, {"count": 501}, {"count": True}, {"seed": -1}, {"variation": 1.1}])
def test_simulation_rejects_invalid_parameters(client, decision_payload, invalid):
    assert client.post("/sensibilidade", json={"decision": decision_payload, **invalid}).status_code == 422


@pytest.mark.parametrize("indistinguishable", [False, True])
def test_pdf_download_uses_a_validated_decision(client, decision_payload, indistinguishable):
    if indistinguishable:
        decision_payload["matrix"] = [[0, 0]] * 3
    response = client.post("/exportar/pdf", json={
        "decision": decision_payload, "names": ["Benefício & impacto", "Custo < R$"], "intermediate": True,
    })
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert "attachment" in response.headers["content-disposition"]
    assert response.content.startswith(b"%PDF-")
    assert response.content.rstrip().endswith(b"%%EOF")
    assert client.post("/exportar/pdf", json={"decision": {**decision_payload, "weights": [0, 0]}}).status_code == 422
