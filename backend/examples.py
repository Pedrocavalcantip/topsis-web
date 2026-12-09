import csv
from pathlib import Path

from models import TopsisRequest

DATA_DIRECTORY = Path(__file__).resolve().parent.parent / "data" / "original"
EXAMPLE_FILES = {
    "ufpe": "ufpe_matrix.csv",
    "p1-p6-p8": "ufpe_p1_p6_p8.csv",
}


def load_example(example_id: str) -> TopsisRequest:
    """Load only original inputs, never published scores; unknown IDs raise KeyError."""
    filename = EXAMPLE_FILES[example_id]
    with (DATA_DIRECTORY / "ufpe_criteria.csv").open(encoding="utf-8", newline="") as handle:
        criteria = list(csv.DictReader(handle))
    with (DATA_DIRECTORY / filename).open(encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        criterion_ids = reader.fieldnames[1:]
        alternatives = list(reader)
    criteria = sorted(
        (criterion for criterion in criteria if criterion["id"] in criterion_ids),
        key=lambda criterion: criterion_ids.index(criterion["id"]),
    )
    return TopsisRequest(
        alternatives=[row["project"] for row in alternatives],
        criteria=[criterion["id"] for criterion in criteria],
        matrix=[[float(row[criterion["id"]]) for criterion in criteria] for row in alternatives],
        directions=[criterion["direction"] for criterion in criteria],
        weights=[1 / len(criteria)] * len(criteria) if example_id == "p1-p6-p8"
        else [float(criterion["weight"]) for criterion in criteria],
    )
