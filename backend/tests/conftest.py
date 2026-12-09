import csv
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from examples import load_example
from main import app
from topsis import calculate_topsis

DATA_DIRECTORY = Path(__file__).resolve().parents[1] / "data"
with (DATA_DIRECTORY / "expected" / "ufpe_ranking.csv").open(encoding="utf-8", newline="") as handle:
    PUBLISHED_RANKING = list(csv.DictReader(handle))


@pytest.fixture
def decision_payload():
    return {
        "alternatives": ["A1", "A2", "A3"],
        "criteria": ["benefit", "cost"],
        "matrix": [[1, 3], [3, 1], [2, 2]],
        "directions": ["maximize", "minimize"],
        "weights": [0.5, 0.5],
    }


@pytest.fixture(scope="session")
def ufpe_result():
    return calculate_topsis(**load_example("ufpe").model_dump())


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client
