from io import BytesIO
from xml.sax.saxutils import escape

from pydantic import BaseModel, ConfigDict, Field
from reportlab.graphics.shapes import Drawing, Rect
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import CondPageBreak, KeepTogether, LongTable, Paragraph, SimpleDocTemplate, TableStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

from models import TopsisRequest
from topsis import calculate_topsis

ACCENT = colors.HexColor("#4c7898")
INK = colors.HexColor("#111111")
MUTED = colors.HexColor("#666666")
LINE = colors.HexColor("#e6e6e6")
BASE = colors.HexColor("#f4f4f4")
HIGHLIGHT = colors.HexColor("#edf3f7")
MARGIN = 44
pdfmetrics.registerFont(TTFont("Vera", "Vera.ttf"))
pdfmetrics.registerFont(TTFont("VeraBold", "VeraBd.ttf"))
pdfmetrics.registerFontFamily("Vera", normal="Vera", bold="VeraBold")


class ReportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decision: TopsisRequest
    names: list[str] | None = None
    units: list[str] | None = None
    weight_method: str | None = Field(default=None, pattern="^(Iguais|Manuais|Ordenação ROC)$")
    intermediate: bool = False
    chart: bool = True


def render_report(request: ReportRequest) -> bytes:
    result = calculate_topsis(**request.decision.model_dump())
    decision = result.decision
    size = len(decision.criteria)
    codes = [f"C{i + 1}" for i in range(size)]
    names = request.names if request.names is not None and len(request.names) == size else codes
    units = request.units if request.units is not None and len(request.units) == size else [""] * size
    indexes = {name: i for i, name in enumerate(decision.alternatives)}
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4, leftMargin=MARGIN, rightMargin=MARGIN,
        topMargin=38, bottomMargin=44, title="Topsis - Relatório da decisão", author="Topsis",
    )
    # Frame padding is included in the document margins, so keep every table inside it.
    width = doc.width - 12
    body = ParagraphStyle("Body", fontName="Vera", fontSize=9, leading=13, textColor=INK, spaceAfter=8)
    note = ParagraphStyle("Note", parent=body, fontSize=8, leading=11, textColor=MUTED)
    title = ParagraphStyle("Title", parent=body, fontName="VeraBold", fontSize=23, leading=28, spaceAfter=8, keepWithNext=True)
    section = ParagraphStyle("Section", parent=body, fontName="VeraBold", fontSize=12, leading=16,
                             spaceBefore=12, spaceAfter=7)
    cell = ParagraphStyle("Cell", parent=body, fontSize=8, leading=11, spaceAfter=0)
    numeric = ParagraphStyle("Numeric", parent=cell, alignment=2)
    heading = ParagraphStyle("TableHeading", parent=cell, fontName="VeraBold", fontSize=7.5, leading=10)
    numeric_heading = ParagraphStyle("NumericHeading", parent=heading, alignment=2)

    def paragraph(value, style=body):
        return Paragraph(escape(str(value)).replace("\n", "<br/>"), style)

    def number(value, original=False):
        if value is None:
            return "Indefinido"
        magnitude = abs(value)
        if magnitude and (magnitude < 0.000001 or magnitude >= 1e10):
            text = format(value, ".6e")
        elif original:
            text = str(value).removesuffix(".0")
        else:
            text = format(value, ".6f")
        return text.replace(".", ",")

    def percentage(weight):
        text = number(weight * 100)
        if "e" in text:
            mantissa, exponent = text.split("e")
            text = mantissa.rstrip("0").rstrip(",") + "e" + exponent
        else:
            text = text.rstrip("0").rstrip(",") if "," in text else text
        return text + "%"

    def table(labels, rows, fractions, numeric_columns=(), best_rows=()):
        data = [[paragraph(value, numeric_heading if j in numeric_columns else heading) for j, value in enumerate(labels)]]
        data.extend([
            value if isinstance(value, Drawing) else paragraph(value, numeric if j in numeric_columns else cell)
            for j, value in enumerate(row)
        ] for row in rows)
        commands = [
            ("BACKGROUND", (0, 0), (-1, 0), BASE),
            ("LINEBELOW", (0, 0), (-1, 0), 0.6, INK),
            ("LINEBELOW", (0, 1), (-1, -1), 0.35, LINE),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]
        for row in best_rows:
            commands.append(("BACKGROUND", (0, row + 1), (-1, row + 1), HIGHLIGHT))
        return LongTable(data, colWidths=[width * f for f in fractions], repeatRows=1,
                         splitInRow=1, hAlign="LEFT", spaceAfter=4, style=TableStyle(commands))

    story = [paragraph("Topsis", note), paragraph("Relatório da decisão", title),
             paragraph(f"{len(decision.alternatives)} alternativas · {size} critérios · Normalização vetorial"
                       + (f" · Pesos {request.weight_method.lower()}" if request.weight_method else ""), note)]

    def add_section(label, content, style=section):
        label_flowable = paragraph(label, style)
        minimum = label_flowable.wrap(width, doc.height)[1] + style.spaceBefore + style.spaceAfter
        # Reserve the heading, any introduction, the table header and its first row.
        # Keeping an entire table with its title would cause avoidable blank space.
        for flowable in content:
            flowable.wrap(width, doc.height)
            if isinstance(flowable, LongTable):
                minimum += sum(flowable._rowHeights[:2])
                break
            minimum += flowable.height + flowable.getSpaceAfter()
        first_table = next((flowable for flowable in content if isinstance(flowable, LongTable)), None)
        if first_table is not None and len(first_table._cellvalues) <= 9:
            story.append(KeepTogether([label_flowable, *content]))
        else:
            story.extend([CondPageBreak(min(minimum + 4, doc.height - 12)), label_flowable, *content])

    if result.status == "ok":
        winners = [entry.alternative for entry in result.ranking if entry.rank == 1]
        winner_label = "Melhor classificada: " if len(winners) == 1 else "Primeiro lugar compartilhado: "
        highlight = ParagraphStyle("Winner", parent=body, textColor=ACCENT, fontName="VeraBold")
        summary = paragraph(winner_label + "; ".join(winners), highlight)
        best_rows = [i for i, entry in enumerate(result.ranking) if entry.rank == 1]
    else:
        summary = paragraph("Alternativas indistinguíveis. Os ideais coincidem, os coeficientes são indefinidos "
                            "e a posição 1 é compartilhada por convenção de exibição.")
        best_rows = []
    add_section("1. Classificação das alternativas", [summary, table(
        ["Posição", "Alternativa", "Empate"],
        ([entry.rank, entry.alternative, "Sim" if entry.tied else "Não"] for entry in result.ranking),
        [.12, .62, .26], numeric_columns=(0,), best_rows=best_rows,
    )])

    if request.chart and result.status == "ok":
        bar_width = width * .5 - 16

        def bar(score):
            drawing = Drawing(bar_width, 12)
            drawing.add(Rect(0, 2, bar_width, 8, fillColor=BASE, strokeColor=None))
            drawing.add(Rect(0, 2, score * bar_width, 8, fillColor=ACCENT, strokeColor=None))
            return drawing

        graph = [paragraph("Coeficientes de proximidade · escala de 0 a 1", note), table(
            ["Alternativa", "Coeficiente C* (0 a 1)"],
            ([entry.alternative, bar(entry.score)] for entry in result.ranking), [.5, .5],
        )]
        # Small charts form a single block; larger ones split only between alternatives.
        story.extend([KeepTogether(graph)] if len(result.ranking) <= 8 else graph)

    add_section("2. Critérios, direções e pesos", [table(
        ["Código", "Critério", "Unidade", "Direção", "Peso (%)"],
        ([codes[i], names[i], units[i] or "-", "Maximizar" if direction == "maximize" else "Minimizar",
          percentage(decision.weights[i])] for i, direction in enumerate(decision.directions)),
        [.11, .35, .18, .18, .18], numeric_columns=(4,),
    )])

    def matrix_section(label, matrix, original=False):
        # Measure the displayed cells (including padding), preserving the font size.
        formatted = [[number(value, original=original) for value in row] for row in matrix]
        column_widths = [max(
            pdfmetrics.stringWidth(codes[j], "VeraBold", heading.fontSize),
            *(pdfmetrics.stringWidth(row[j], "Vera", cell.fontSize) for row in formatted),
        ) + 16 for j in range(size)]
        available = width * .68
        blocks = []
        start = 0
        while start < size:
            stop = start
            used = 0
            while stop < size and (stop == start or used + column_widths[stop] <= available):
                used += column_widths[stop]
                stop += 1
            blocks.append((start, stop))
            start = stop
        # Each horizontal slice repeats the alternative column and all table headers.
        for start, stop in blocks:
            widths = column_widths[start:stop]
            numeric_width = sum(widths)
            matrix_table = table(
                ["Alternativa", *codes[start:stop]],
                ([name, *row[start:stop]] for name, row in zip(decision.alternatives, formatted)),
                [.32] + [.68 * value / numeric_width for value in widths],
                numeric_columns=tuple(range(1, stop - start + 1)),
            )
            caption = f"{label} · {codes[start]} a {codes[stop - 1]}" if len(blocks) > 1 else label
            add_section(caption, [matrix_table])

    matrix_section("3. Matriz original", decision.matrix, original=True)
    if request.intermediate:
        matrix_section("4. Matriz normalizada", result.normalized_matrix)
        matrix_section("5. Matriz ponderada", result.weighted_matrix)
        add_section("6. Soluções ideais positiva e negativa", [table(
            ["Critério", "A+ · ideal positivo", "A- · ideal negativo"],
            ([codes[j], number(result.positive_ideal[j]), number(result.negative_ideal[j])] for j in range(size)),
            [.24, .38, .38], numeric_columns=(1, 2),
        )])

    add_section("7. Distâncias e coeficientes finais", [table(
        ["Alternativa", "D+ · até A+", "D- · até A-", "Coeficiente C*"],
        ([entry.alternative, number(result.distances_positive[indexes[entry.alternative]]),
          number(result.distances_negative[indexes[entry.alternative]]), number(entry.score)] for entry in result.ranking),
        [.40, .20, .20, .20], numeric_columns=(1, 2, 3), best_rows=best_rows,
    ), paragraph("Valores normalizados, ponderados, distâncias e coeficientes são adimensionais. "
                 "Valores calculados são apresentados com seis casas decimais; magnitudes extremas usam notação científica. "
                 "C* expressa proximidade relativa ao ideal, sem interpretação probabilística.", note)])

    if result.warnings:
        story.append(paragraph("Observações do cálculo", section))
        # Use public criterion codes in warnings as well as in tables.
        public_warnings = []
        if result.zero_columns:
            public_warnings.append("Colunas zeradas: " + ", ".join(codes[decision.criteria.index(c)] for c in result.zero_columns) + ". Normalizadas como zero.")
        if result.constant_criteria:
            public_warnings.append("Critérios constantes: " + ", ".join(codes[decision.criteria.index(c)] for c in result.constant_criteria) + ". Não discriminam alternativas.")
        if any(weight == 0 for weight in decision.weights):
            public_warnings.append("Critérios com peso zero não influenciam o resultado.")
        if result.status == "ok" and any(entry.tied for entry in result.ranking):
            public_warnings.append("Empates numéricos compartilham a classificação (1, 1, 3), com tolerância absoluta de 1e-12.")
        story.extend(paragraph(warning, note) for warning in public_warnings)

    def footer(canvas, document):
        canvas.saveState()
        canvas.setStrokeColor(LINE)
        canvas.line(MARGIN + 6, 34, A4[0] - MARGIN - 6, 34)
        canvas.setFillColor(MUTED)
        canvas.setFont("Vera", 7)
        canvas.drawString(MARGIN + 6, 22, "Topsis · Relatório da decisão")
        canvas.drawRightString(A4[0] - MARGIN - 6, 22, f"Página {document.page}")
        canvas.restoreState()

    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return buffer.getvalue()
