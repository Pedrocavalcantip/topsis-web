"""The user's manually validated supplier decision, with an analytic reference."""
from math import sqrt

import numpy as np
import pytest

from models import TopsisRequest
from scenarios import SimulationRequest, simulate


DECISION = dict(
    alternatives=['Fornecedor A', 'Fornecedor B', 'Fornecedor C'],
    criteria=['csv-criterion-0', 'csv-criterion-1', 'csv-criterion-2'],
    matrix=[[80, 6, 120], [95, 9, 180], [70, 4, 90]],
    directions=['maximize', 'maximize', 'minimize'], weights=[.45, .35, .2],
)


def reference(weights):
    normalized = np.array([[80/sqrt(20325), 6/sqrt(133), 120/sqrt(54900)],
                           [95/sqrt(20325), 9/sqrt(133), 180/sqrt(54900)],
                           [70/sqrt(20325), 4/sqrt(133), 90/sqrt(54900)]])
    weighted = normalized * weights
    positive = weighted[[1, 1, 2], [0, 1, 2]]
    negative = weighted[[2, 2, 1], [0, 1, 2]]
    positive_squared = (weighted-positive)**2
    negative_squared = (weighted-negative)**2
    plus = np.sqrt(positive_squared.sum(axis=1))
    minus = np.sqrt(negative_squared.sum(axis=1))
    return dict(normalized_matrix=normalized, weighted_matrix=weighted, positive_ideal=positive,
                negative_ideal=negative, positive_squared_contributions=positive_squared,
                negative_squared_contributions=negative_squared, distances_positive=plus,
                distances_negative=minus, scores=minus/(plus+minus))


@pytest.mark.parametrize('weights,rounded,ranking', [
    ([.45,.35,.2], [.446902,.690056,.309944], ['Fornecedor B','Fornecedor A','Fornecedor C']),
    ([1/3]*3, [.506946,.549053,.450947], ['Fornecedor B','Fornecedor A','Fornecedor C']),
    ([7/15,7/15,1/15], [.404001,.894990,.105010], ['Fornecedor B','Fornecedor A','Fornecedor C']),
    ([1/9,1/9,7/9], [.657418,.148165,.851835], ['Fornecedor C','Fornecedor A','Fornecedor B']),
])
def test_supplier_six_stages_and_four_sensitivity_scenarios(client, weights, rounded, ranking):
    response = client.post('/topsis', json={**DECISION, 'weights':weights})
    assert response.status_code == 200
    actual=response.json()
    expected=reference(weights)
    for key,values in expected.items():
        np.testing.assert_allclose(actual[key],values,atol=2e-16,rtol=0)
    np.testing.assert_allclose(actual['scores'],rounded,atol=5e-7,rtol=0)
    assert [entry['alternative'] for entry in actual['ranking']] == ranking
    if weights == DECISION['weights']:
        np.testing.assert_allclose(actual['scores'],[.44690166,.69005583,.30994417],atol=5e-9,rtol=0)
        np.testing.assert_allclose(actual['distances_positive'],[.10576818,.07682213,.17103582],atol=5e-9,rtol=0)
        np.testing.assert_allclose(actual['distances_negative'],[.08546035,.17103582,.07682213],atol=5e-9,rtol=0)


def test_supplier_simulation_seed_weights_and_independent_frequencies(client):
    request=SimulationRequest(decision=TopsisRequest(**DECISION),count=100,seed=42,variation=.2)
    response=client.post('/sensibilidade',json=request.model_dump())
    assert response.status_code == 200
    actual=response.json()
    assert actual == client.post('/sensibilidade',json=request.model_dump()).json()
    other=simulate(request.model_copy(update={'seed':43}))
    assert actual['weights'] != other.weights
    rng=np.random.default_rng(42)
    weights=np.array(DECISION['weights'])*(0.8+0.4*rng.random((100,3)))
    weights /= weights.sum(axis=1,keepdims=True)
    np.testing.assert_allclose(actual['weights'],weights,atol=2e-16,rtol=0)
    counts={a:{} for a in DECISION['alternatives']}
    for w in actual['weights']:
        order=np.argsort(-reference(w)['scores'])
        for rank,index in enumerate(order,1):
            positions=counts[DECISION['alternatives'][index]]
            positions[str(rank)]=positions.get(str(rank),0)+1
    assert actual['frequencies'] == [dict(alternative=name,positions=positions) for name,positions in counts.items()]
    assert actual['indistinguishable'] == 0


def test_atlas_boreal_cais_audited_scores_and_seeded_simulation():
    from scenarios import SimulationRequest, simulate
    from models import TopsisRequest
    decision = TopsisRequest(
        alternatives=['Atlas', 'Boreal', 'Cais'], criteria=['Qualidade', 'Prazo', 'Custo'],
        matrix=[[80, 8, 120], [95, 12, 180], [70, 6, 100]],
        directions=['maximize', 'minimize', 'minimize'], weights=[.5, .3, .2],
    )
    from topsis import calculate_topsis
    result = calculate_topsis(**decision.model_dump())
    assert [entry.alternative for entry in result.ranking] == ['Cais', 'Atlas', 'Boreal']
    np.testing.assert_allclose([entry.score for entry in result.ranking],
                               [.603338572640, .593772831858, .396661427360], atol=5e-13, rtol=0)
    request = SimulationRequest(decision=decision, seed=42, count=100, variation=.2)
    simulation = simulate(request)
    assert {row.alternative: row.positions.get(1, 0) for row in simulation.frequencies} == {
        'Cais': 66, 'Atlas': 34, 'Boreal': 0,
    }
    assert simulation == simulate(request)
    assert simulation.weights != simulate(request.model_copy(update={'seed': 43})).weights
    assert simulate(request.model_copy(update={'variation': 0})).weights == [decision.weights] * 100
