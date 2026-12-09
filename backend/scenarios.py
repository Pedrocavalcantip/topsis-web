from collections import Counter
from math import fsum
from typing import Annotated

import numpy as np
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from models import FiniteNumber, Identifier, TopsisRequest
from topsis import calculate_topsis


class RocRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    order: list[Identifier] = Field(min_length=1)

    @field_validator("order")
    @classmethod
    def unique_order(cls, order: list[str]) -> list[str]:
        if len(order) != len(set(order)):
            raise ValueError("Ordene cada critério uma única vez.")
        return order


class RocResult(BaseModel):
    order: list[str]
    weights: list[float]


def roc_weights(size: int) -> list[float]:
    weights = [0.0] * size
    suffix = 0.0
    for rank in range(size, 0, -1):
        suffix += 1 / rank
        weights[rank - 1] = suffix / size
    return weights


class SimulationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decision: TopsisRequest
    count: Annotated[int, Field(strict=True, ge=1, le=500)] = 100
    seed: Annotated[int, Field(strict=True, ge=0, le=2**32 - 1)] = 42
    variation: Annotated[FiniteNumber, Field(ge=0, le=1)] = 0.20

    @model_validator(mode="after")
    def limit_work(self):
        if self.count * len(self.decision.alternatives) * len(self.decision.criteria) > 2_000_000:
            raise ValueError("Reduza o número de cenários para esta matriz (limite de 2 milhões de células simuladas).")
        return self


class PositionFrequency(BaseModel):
    alternative: str
    positions: dict[int, int]


class SimulationResult(BaseModel):
    count: int
    seed: int
    variation: float
    weights: list[list[float]]
    indistinguishable: int
    frequencies: list[PositionFrequency]


def simulate(request: SimulationRequest) -> SimulationResult:
    decision = request.decision.model_dump()
    original = request.decision.weights
    rng = np.random.Generator(np.random.PCG64(request.seed))
    counts = {name: Counter() for name in request.decision.alternatives}
    weights = []
    indistinguishable = 0
    for _ in range(request.count):
        if request.variation:
            # Uniform U[1-v, 1+v). Positive factors preserve the active set.
            perturbed = [
                base * ((1 - request.variation) + 2 * request.variation * draw)
                for base, draw in zip(original, rng.random(len(original)))
            ]
            total = fsum(perturbed)
            scenario = [weight / total for weight in perturbed] if total else original
        else:
            scenario = original
        weights.append(scenario)
        result = calculate_topsis(**{**decision, "weights": scenario})
        if result.status == "indistinguishable":
            indistinguishable += 1
            continue
        for entry in result.ranking:
            counts[entry.alternative][entry.rank] += 1
    return SimulationResult(
        count=request.count, seed=request.seed, variation=request.variation, weights=weights,
        indistinguishable=indistinguishable,
        frequencies=[PositionFrequency(alternative=name, positions=positions) for name, positions in counts.items()],
    )
