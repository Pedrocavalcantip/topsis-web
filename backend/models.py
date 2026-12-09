from math import fsum, isclose
from sys import float_info
from typing import Annotated, Literal, Self

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

WEIGHT_SUM_TOLERANCE = 1e-9
TIE_TOLERANCE = 1e-12

Identifier = Annotated[
    str, StringConstraints(strict=True, strip_whitespace=True, min_length=1)
]
FiniteNumber = Annotated[float, Field(strict=True, allow_inf_nan=False)]
Weight = Annotated[FiniteNumber, Field(ge=0)]
Score = Annotated[FiniteNumber, Field(ge=0, le=1)]
Preference = Literal["maximize", "minimize"]
MatrixRow = Annotated[list[FiniteNumber], Field(min_length=1)]


class TopsisRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    alternatives: list[Identifier] = Field(
        min_length=1, description="Identificadores únicos, na ordem das linhas."
    )
    criteria: list[Identifier] = Field(
        min_length=1, description="Identificadores únicos, na ordem das colunas."
    )
    matrix: list[MatrixRow] = Field(
        min_length=1, description="Matriz retangular de números finitos; sem coerção de texto ou booleanos."
    )
    directions: list[Preference] = Field(
        min_length=1, description="Preferência de cada critério: maximize ou minimize."
    )
    weights: list[Weight] = Field(
        min_length=1,
        description=(
            "Pesos não negativos; soma 1 com tolerância absoluta de 1e-9, "
            "sem renormalização automática."
        ),
    )

    @field_validator("weights")
    @classmethod
    def reject_subnormal_weights(cls, values: list[float]) -> list[float]:
        if any(0 < weight < float_info.min for weight in values):
            raise ValueError(
                "Pesos subnormais (0 < peso < 2.2250738585072014e-308) não são "
                "suportados: a precisão float64 não garante uma ponderação confiável. "
                "Os pesos não foram alterados."
            )
        return values

    @field_validator("alternatives", "criteria")
    @classmethod
    def unique_identifiers(cls, values: list[str]) -> list[str]:
        if len(values) != len(set(values)):
            raise ValueError("Os identificadores devem ser únicos após remover espaços externos.")
        return values

    @model_validator(mode="after")
    def compatible_dimensions_and_weights(self) -> Self:
        if len(self.matrix) != len(self.alternatives):
            raise ValueError("O número de linhas da matriz deve corresponder ao de alternativas.")
        size = len(self.criteria)
        for index, row in enumerate(self.matrix, start=1):
            if len(row) != size:
                raise ValueError(
                    f"A linha {index} da matriz deve ter {size} valores, um por critério."
                )
        if len(self.directions) != size or len(self.weights) != size:
            raise ValueError("Cada critério deve ter exatamente uma direção e um peso.")
        try:
            total = fsum(self.weights)
        except OverflowError as error:
            raise ValueError("A soma dos pesos deve ser 1.") from error
        if not isclose(total, 1.0, rel_tol=0.0, abs_tol=WEIGHT_SUM_TOLERANCE):
            raise ValueError("A soma dos pesos deve ser 1, com tolerância absoluta de 1e-9.")
        return self


class RankingEntry(BaseModel):
    alternative: str
    rank: int = Field(ge=1, description="Classificação compartilhada nos empates (1, 1, 3).")
    score: Score | None = Field(description="Proximidade relativa; null quando indefinida (0/0).")
    tied: bool = Field(description="Há mais de uma alternativa nesta classificação.")


class TopsisResult(BaseModel):
    decision: TopsisRequest = Field(description="Entradas validadas, na ordem original.")
    normalized_matrix: list[list[FiniteNumber]]
    weighted_matrix: list[list[FiniteNumber]]
    positive_ideal: list[FiniteNumber]
    negative_ideal: list[FiniteNumber]
    positive_squared_contributions: list[list[FiniteNumber]]
    negative_squared_contributions: list[list[FiniteNumber]]
    positive_relative_contributions: list[list[Score] | None]
    negative_relative_contributions: list[list[Score] | None]
    distances_positive: list[FiniteNumber]
    distances_negative: list[FiniteNumber]
    scores: list[Score | None] = Field(description="Coeficientes na ordem original das alternativas.")
    ranking: list[RankingEntry] = Field(description="Ordem decrescente; posições compartilhadas nos empates.")
    status: Literal["ok", "indistinguishable"] = Field(
        description="indistinguishable: as soluções ideais coincidem, sem diferenciação."
    )
    zero_columns: list[str]
    constant_criteria: list[str]
    tie_tolerance: FiniteNumber = TIE_TOLERANCE
    warnings: list[str] = Field(description="Explicações sobre critérios sem discriminação e empates.")


class ErrorResponse(BaseModel):
    detail: str
