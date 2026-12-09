import csv
import re
from io import StringIO
from math import isfinite

from pydantic import BaseModel

from models import Preference

HEADER = re.compile(r"(.*?)\s*(?:\[([^\[\]]*)\])?\s*(?:\((max|min)\))?", re.I | re.S)
NUMBER = re.compile(r"[+-]?(?:[0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)(?:[eE][+-]?[0-9]+)?")
LABELS = {"alternativa", "alternative", "projeto", "project"}


class CsvCriterion(BaseModel):
    name: str
    unit: str | None
    direction: Preference | None


class CsvMatrix(BaseModel):
    criteria: list[CsvCriterion]
    alternatives: list[str]
    matrix: list[list[float]]


class CsvIssues(ValueError):
    def __init__(self, issues: list[dict]):
        self.issues = issues


def parse_decision_csv(text: str) -> CsvMatrix:
    text = text.removeprefix("\ufeff")
    # Both readers understand quoted headers. A valid first field identifies
    # the delimiter even when a quoted criterion contains the other separator.
    for delimiter in (";", ","):
        reader = csv.reader(StringIO(text, newline=""), delimiter=delimiter, strict=True)
        try:
            header = next(reader, [])
        except csv.Error:
            continue
        if len(header) >= 2 and header[0].strip().casefold() in LABELS:
            break
    else:
        raise CsvIssues([issue(1, 1, "Use Alternativa no cabeçalho, seguida dos critérios.")])

    errors = []
    criteria = []
    names = set()
    for column, cell in enumerate(header[1:], 2):
        trimmed = cell.strip()
        match = HEADER.fullmatch(trimmed)
        name, unit, direction = match.groups() if match else (trimmed, None, None)
        name = name.strip()
        if not name or name in names:
            errors.append(issue(1, column, "Informe um nome de critério preenchido e único."))
        names.add(name)
        preference = {"max": "maximize", "min": "minimize"}.get((direction or "").lower())
        criteria.append(CsvCriterion(name=name, unit=unit.strip() if unit is not None else None, direction=preference))

    alternatives = []
    matrix = []
    seen = set()
    line = reader.line_num + 1
    try:
        for row in reader:
            if row:
                name = row[0].strip()
                if not name or name in seen:
                    errors.append(issue(line, 1, "Informe um nome de alternativa preenchido e único."))
                seen.add(name)
                alternatives.append(name)
                if len(row) != len(header):
                    errors.append(issue(line, min(len(row), len(header)) + 1, f"Esperadas {len(header)} colunas; encontradas {len(row)}."))
                values = []
                for column, value in enumerate(row[1:len(header)], 2):
                    value = value.strip()
                    number = float(value.replace(",", ".")) if NUMBER.fullmatch(value) else None
                    if number is None or not isfinite(number):
                        errors.append(issue(line, column, "Informe um número finito, sem separador de milhar."))
                    else:
                        values.append(number)
                matrix.append(values)
            line = reader.line_num + 1
    except csv.Error:
        errors.append(issue(line, None, "Registro CSV inválido. Confira as aspas e os separadores."))
    if not alternatives and not errors:
        errors.append(issue(line, 1, "Inclua ao menos uma alternativa."))
    if errors:
        raise CsvIssues(errors)
    return CsvMatrix(criteria=criteria, alternatives=alternatives, matrix=matrix)


def issue(line: int, column: int | None, message: str) -> dict:
    location = f"Linha {line}" + (f", coluna {column}" if column is not None else "")
    return {"loc": [location], "msg": message, "type": "invalid_csv"}
