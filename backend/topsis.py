import numpy as np

from models import (
    TIE_TOLERANCE,
    Preference,
    RankingEntry,
    TopsisRequest,
    TopsisResult,
)


def relative_contributions(delta: np.ndarray) -> list[list[float] | None]:
    """Classical delta² / sum(delta²), scaled before squaring to avoid underflow."""
    scales = np.max(np.abs(delta), axis=1, keepdims=True)
    scaled = np.divide(delta, scales, out=np.zeros_like(delta), where=scales != 0)
    squared = np.square(scaled)
    totals = squared.sum(axis=1)
    return [None if total == 0 else (row / total).tolist()
            for row, total in zip(squared, totals)]


def calculate_topsis(
    alternatives: list[str],
    criteria: list[str],
    matrix: list[list[float]],
    directions: list[Preference],
    weights: list[float],
) -> TopsisResult:
    """Validate inputs and calculate classical TOPSIS without rounding or HTTP dependencies."""
    decision = TopsisRequest(
        alternatives=alternatives,
        criteria=criteria,
        matrix=matrix,
        directions=directions,
        weights=weights,
    )
    original = np.array(decision.matrix, dtype=np.float64)
    weight_vector = np.array(decision.weights, dtype=np.float64)

    # Factoring out a positive column scale preserves x / ||x|| and avoids
    # overflow/underflow when squaring very large/small finite input values.
    column_scales = np.max(np.abs(original), axis=0)
    scaled = np.divide(
        original, column_scales, out=np.zeros_like(original), where=column_scales != 0
    )
    scaled_norms = np.linalg.norm(scaled, axis=0)
    normalized = np.divide(
        scaled, scaled_norms, out=np.zeros_like(scaled), where=scaled_norms != 0
    )
    weighted = normalized * weight_vector

    maximize = np.array([direction == "maximize" for direction in decision.directions])
    column_min = weighted.min(axis=0)
    column_max = weighted.max(axis=0)
    positive_ideal = np.where(maximize, column_max, column_min)
    negative_ideal = np.where(maximize, column_min, column_max)

    positive_delta = weighted - positive_ideal
    negative_delta = weighted - negative_ideal
    # hypot.reduce is the Euclidean norm, with stable handling of tiny deltas.
    distances_positive = np.hypot.reduce(positive_delta, axis=1)
    distances_negative = np.hypot.reduce(negative_delta, axis=1)

    zero_columns = [criterion for criterion, scale in zip(decision.criteria, column_scales) if scale == 0]
    constant_criteria = [
        criterion
        for criterion, constant in zip(decision.criteria, np.all(original == original[0], axis=0))
        if constant
    ]
    warnings = []
    if zero_columns:
        warnings.append(
            f"Colunas inteiramente zeradas ({', '.join(zero_columns)}) foram normalizadas como zero."
        )
    if constant_criteria:
        warnings.append(
            f"Critérios constantes ({', '.join(constant_criteria)}) não discriminam alternativas."
        )
    zero_weight = [
        criterion for criterion, weight in zip(decision.criteria, decision.weights) if weight == 0
    ]
    if zero_weight:
        warnings.append(f"Critérios com peso zero ({', '.join(zero_weight)}) não influenciam o resultado.")

    differentiated = bool(np.any(positive_ideal != negative_ideal))
    if not differentiated:
        scores = [None] * len(decision.alternatives)
        groups = [list(range(len(decision.alternatives)))]
        warnings.append(
            "Não existe diferenciação pelo método nos critérios com peso positivo. "
            "As distâncias são zero e os coeficientes são indefinidos (0/0), representados por null. "
            "Todas as alternativas compartilham a posição 1; "
            "a ordem de entrada é apenas uma convenção de exibição."
        )
    else:
        coefficients = distances_negative / (distances_positive + distances_negative)
        scores = coefficients.tolist()
        groups: list[list[int]] = []
        for index in np.argsort(-coefficients, kind="stable").tolist():
            if not groups or scores[groups[-1][0]] - scores[index] > TIE_TOLERANCE:
                groups.append([index])
            else:
                groups[-1].append(index)
        if any(len(group) > 1 for group in groups):
            warnings.append(
                "Coeficientes com diferença absoluta de até 1e-12 em relação ao maior do grupo "
                "compartilham a classificação (1, 1, 3). Coeficientes exatamente iguais mantêm a ordem de entrada."
            )

    ranking = []
    position = 1
    for group in groups:
        for index in group:
            ranking.append(
                RankingEntry(
                    alternative=decision.alternatives[index],
                    rank=position,
                    score=scores[index],
                    tied=len(group) > 1,
                )
            )
        position += len(group)

    return TopsisResult(
        decision=decision,
        normalized_matrix=normalized.tolist(),
        weighted_matrix=weighted.tolist(),
        positive_ideal=positive_ideal.tolist(),
        negative_ideal=negative_ideal.tolist(),
        positive_squared_contributions=np.square(positive_delta).tolist(),
        negative_squared_contributions=np.square(negative_delta).tolist(),
        positive_relative_contributions=relative_contributions(positive_delta),
        negative_relative_contributions=relative_contributions(negative_delta),
        distances_positive=distances_positive.tolist(),
        distances_negative=distances_negative.tolist(),
        scores=scores,
        ranking=ranking,
        status="ok" if differentiated else "indistinguishable",
        zero_columns=zero_columns,
        constant_criteria=constant_criteria,
        warnings=warnings,
    )
