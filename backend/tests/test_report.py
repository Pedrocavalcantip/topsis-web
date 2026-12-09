"""Content and pagination checks using the existing Poppler executable."""
import shutil
import subprocess

import pytest

from examples import load_example
from models import TopsisRequest
from report import ReportRequest, render_report

pytestmark = pytest.mark.skipif(shutil.which("pdftotext") is None, reason="Poppler is needed to inspect PDFs")


def pdf_text(request):
    content = render_report(request)
    return subprocess.run(["pdftotext", "-layout", "-", "-"], input=content, capture_output=True, check=True).stdout.decode()


def suppliers():
    return TopsisRequest(
        alternatives=["Fornecedor A", "Fornecedor B", "Fornecedor C"],
        criteria=["csv-criterion-0", "csv-criterion-1", "csv-criterion-2"],
        matrix=[[80, 6, 120], [95, 9, 180], [70, 4, 90]],
        directions=["maximize", "maximize", "minimize"], weights=[.45, .35, .2],
    )


@pytest.mark.parametrize("example", ["suppliers", "p1-p6-p8", "ufpe"])
@pytest.mark.parametrize("intermediate,chart", [(False, False), (False, True), (True, False), (True, True)])
def test_report_sections_options_and_public_codes(example, intermediate, chart):
    decision = suppliers() if example == "suppliers" else load_example(example)
    text = pdf_text(ReportRequest(decision=decision, intermediate=intermediate, chart=chart))
    for section in ["1. Classificação das alternativas", "2. Critérios, direções e pesos", "3. Matriz original", "7. Distâncias e coeficientes finais"]:
        assert section in text
    for section in ["4. Matriz normalizada", "5. Matriz ponderada", "6. Soluções ideais positiva e negativa"]:
        assert (section in text) == intermediate
    assert ("Coeficientes de proximidade" in text) == chart
    assert "Referência científica" not in text and "10.1155" not in text and "Nascimento" not in text
    assert "csv-criterion" not in text
    assert "%" in text and "Melhor classificada:" in text
    pages = text.split("\f")[:-1]
    for i, page in enumerate(pages, 1):
        assert f"Página {i}" in page and "Topsis" in page
    if example == "suppliers":
        assert "45%" in text and "0,690056" in text
        if chart:
            page = next(page for page in pages if "Coeficientes de proximidade" in page)
            chart_text = page.split("Coeficientes de proximidade", 1)[1].split("2. Critérios", 1)[0]
            assert all(name in chart_text for name in decision.alternatives)
    if intermediate:
        assert "A+" in text and "A-" in text


def test_report_highlights_all_winners_and_keeps_undefined_separate():
    decision = suppliers().model_copy(update={"matrix": [[80, 6, 120], [80, 6, 120], [60, 4, 180]]})
    text = pdf_text(ReportRequest(decision=decision, intermediate=True))
    assert "Primeiro lugar compartilhado: Fornecedor A; Fornecedor B" in text
    assert "Melhor classificada:" not in text
    decision.matrix = [[1, 1, 1]] * 3
    text = pdf_text(ReportRequest(decision=decision, intermediate=True, chart=True))
    assert "Alternativas indistinguíveis" in text and text.count("Indefinido") == 3
    assert "Coeficientes de proximidade" not in text and "Melhor classificada:" not in text


def test_large_report_wraps_names_repeats_headers_and_has_no_empty_pages():
    decision = TopsisRequest(
        alternatives=[f"Fornecedor {i:02d} com nome extenso para conferir a continuidade da tabela" for i in range(35)],
        criteria=[f"csv-criterion-{j}" for j in range(9)],
        matrix=[[float((i + j) % 11) for j in range(9)] for i in range(35)],
        directions=["maximize", "minimize", "maximize"] * 3, weights=[1/9] * 9,
    )
    text = pdf_text(ReportRequest(decision=decision, names=["Critério com nome longo " + str(j) for j in range(9)], intermediate=True))
    assert "C9" in text and "Fornecedor 00" in text and "Fornecedor 34" in text
    assert "csv-criterion" not in text and text.count("Alternativa") > 12
    for page in text.split("\f")[:-1]:
        assert len(page.rsplit("Topsis", 1)[0].split()) > 20


def test_tiny_defined_distances_are_not_printed_as_zero():
    decision = TopsisRequest(alternatives=['A', 'B', 'C'], criteria=['x', 'constant'],
                             matrix=[[0, 1], [1, 1], [3, 1]], directions=['maximize'] * 2,
                             weights=[1e-300, 1])
    text = pdf_text(ReportRequest(decision=decision, intermediate=True))
    assert '6,324555e-301' in text
    assert '3,162278e-301' in text
    assert '0,333333' in text


def test_five_criteria_fit_together_in_all_matrix_sections():
    decision = TopsisRequest(
        alternatives=[f"Notebook {i}" for i in range(5)],
        criteria=[f"c{j}" for j in range(5)],
        matrix=[[3500 + i * 200, 8 + i * 4, 256 + i * 128, 1.2 + i * .2, 6 + i] for i in range(5)],
        directions=["minimize", "maximize", "maximize", "minimize", "maximize"],
        weights=[.3, .25, .2, .15, .1],
    )
    text = pdf_text(ReportRequest(decision=decision, intermediate=True))
    for title in ["3. Matriz original", "4. Matriz normalizada", "5. Matriz ponderada"]:
        content = text.split(title, 1)[1].split("\f", 1)[0]
        header = next(line for line in content.splitlines() if "Alternativa" in line)
        assert all(f"C{j}" in header for j in range(1, 6))
        assert text.count(title) == 1
    assert "30%" in text and "30,000000%" not in text


def test_percentage_precision_adapts_without_hiding_small_positive_weights():
    decision = suppliers().model_copy(update={"weights": [1e-300, 1/3, 2/3]})
    text = pdf_text(ReportRequest(decision=decision))
    assert "1e-298%" in text
    assert "33,333333%" in text and "66,666667%" in text
