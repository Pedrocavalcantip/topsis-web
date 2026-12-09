from typing import Literal

from fastapi import FastAPI, HTTPException, Path, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from decision_csv import CsvIssues, CsvMatrix, parse_decision_csv
from report import ReportRequest, render_report
from scenarios import RocRequest, RocResult, SimulationRequest, SimulationResult, roc_weights, simulate
from examples import load_example
from models import ErrorResponse, TopsisRequest, TopsisResult
from topsis import calculate_topsis

app = FastAPI(
    title="TOPSIS Web API",
    description="API do Sistema de Apoio à Decisão TOPSIS Web.",
    version="0.1.0",
)


class HealthResponse(BaseModel):
    status: Literal["ok"]


@app.get("/health", response_model=HealthResponse, summary="Verificar a API")
def health() -> HealthResponse:
    return HealthResponse(status="ok")


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, error: RequestValidationError) -> JSONResponse:
    # Do not echo invalid inputs: NaN/Infinity cannot be encoded as valid JSON.
    return JSONResponse(
        status_code=422,
        content={
            "detail": [
                {"loc": list(item["loc"]), "msg": item["msg"], "type": item["type"]}
                for item in error.errors()
            ]
        },
    )


@app.post("/topsis", response_model=TopsisResult, summary="Calcular TOPSIS clássico")
def topsis(decision: TopsisRequest) -> TopsisResult:
    """Retorna entradas, matrizes, ideais, contribuições quadráticas, distâncias e ranking.

    Não arredonda valores intermediários. Empates compartilham a classificação;
    ausência de diferenciação retorna status indistinguishable e coeficientes null.
    """
    return calculate_topsis(**decision.model_dump())


@app.get(
    "/exemplos/{id}",
    response_model=TopsisRequest,
    responses={404: {"model": ErrorResponse, "description": "Exemplo não encontrado"}},
    summary="Carregar entradas de um exemplo científico",
)
def example(
    id: str = Path(description="ufpe: estudo completo; p1-p6-p8: exemplo didático 3 × 3 (A/B/H; pesos 1/3)."),
) -> TopsisRequest:
    """Retorna um corpo pronto para POST /topsis, somente com dados originais."""
    try:
        return load_example(id)
    except KeyError:
        raise HTTPException(
            status_code=404, detail="Exemplo não encontrado. Use ufpe ou p1-p6-p8."
        ) from None


class CsvRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    text: str = Field(max_length=2_000_000)


@app.post("/csv/validar", response_model=CsvMatrix, summary="Validar uma matriz CSV")
def validate_csv(request: CsvRequest) -> CsvMatrix:
    try:
        return parse_decision_csv(request.text)
    except CsvIssues as error:
        raise HTTPException(status_code=422, detail=error.issues) from None


@app.post("/pesos/ordenacao", response_model=RocResult, summary="Calcular pesos por ROC")
def ordered_weights(request: RocRequest) -> RocResult:
    return RocResult(order=request.order, weights=roc_weights(len(request.order)))


@app.post("/sensibilidade", response_model=SimulationResult, summary="Simular cenários de pesos")
def sensitivity(request: SimulationRequest) -> SimulationResult:
    try:
        return simulate(request)
    except ValidationError as error:
        raise HTTPException(
            status_code=422,
            detail="Não foi possível simular os pesos com precisão confiável. " + error.errors()[0]["msg"],
        ) from None


@app.post(
    "/exportar/pdf", response_class=Response, summary="Gerar relatório da decisão",
    responses={200: {"content": {"application/pdf": {}}}},
)
def export_pdf(request: ReportRequest) -> Response:
    return Response(
        content=render_report(request),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="topsis-relatorio.pdf"'},
    )
