<div align="center">
  <h1>Topsis</h1>
  <p>Sistema de Apoio à Decisão Multicritério</p>
  <p><strong><a href="https://topsis-web-one.vercel.app">Acessar o Topsis →</a></strong></p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-16.5-171717?style=flat" alt="Next.js 16.5" />
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat" alt="TypeScript 6.0" />
    <img src="https://img.shields.io/badge/FastAPI-0.165-009688?style=flat" alt="FastAPI 0.165" />
    <img src="https://img.shields.io/badge/Python-3.12%2B-3776AB?style=flat" alt="Python 3.12 ou superior" />
    <img src="https://img.shields.io/badge/NumPy-2.5-4D77CF?style=flat" alt="NumPy 2.5" />
  </p>
</div>

![Home do Topsis, com apresentação do método e acesso à criação de decisões e ao estudo UFPE](docs/images/home.webp)

[Sobre](#sobre-o-projeto) · [Demonstração](#demonstração) · [Estudo UFPE](#reprodução-científica--ufpe) · [Instalação](#instalação-e-execução-local) · [Como utilizar](#como-utilizar) · [Validação](#validação-e-qualidade) · [Deploy](#deploy)

## Sobre o projeto

O **Topsis** é uma aplicação Web que utiliza o TOPSIS clássico (*Technique for Order Preference by Similarity to Ideal Solution*) para auxiliar na resolução de problemas de decisão multicritério. Permite comparar alternativas considerando critérios, direções de preferência e pesos definidos pelo usuário, sem exigir conhecimento matemático prévio.

O projeto foi desenvolvido na **Universidade Federal de Pernambuco (UFPE)**, **Centro de Informática (CIn)**, para a disciplina **Sistemas de Apoio à Decisão — CIN0192**, no semestre **2026.2**, por **Pedro Cavalcanti e Felipe Coutinho**.

## Funcionalidades

| Grupo | Recursos implementados |
| --- | --- |
| Configuração da decisão | Critérios e alternativas personalizados; maximização e minimização; importação CSV; estudo UFPE completo e exemplo didático do seminário (3 × 3); pesos iguais, manuais ou por ordenação ROC. |
| Resultados e transparência | Ranking e coeficientes de proximidade; memória de cálculo em seis etapas; gráficos de coeficientes e distâncias; heatmap da matriz ponderada; radar de desempenho; dispersão das distâncias e contribuições por critério. |
| Extensões de apoio à decisão | Sensibilidade aos pesos; simulações com sementes reproduzíveis; limite de priorização e tratamento de empates. |
| Usabilidade | Interface responsiva; validação de entradas; persistência local no navegador e exportação CSV/PDF. |

## Demonstração

### Configuração da decisão

O formulário reúne critérios, avaliações das alternativas e configuração dos pesos em três etapas, com validação antes do cálculo.

![Nova decisão na etapa de pesos, com opções de pesos iguais, manuais e ordenação ROC](docs/images/nova-decisao.webp)

### Resultados

O ranking apresenta classificação, coeficientes e distâncias. O limite de priorização permite destacar um corte na lista, respeitando os grupos empatados.

![Ranking do exemplo didático, com P8 em primeiro lugar e comparação dos coeficientes das três alternativas](docs/images/ranking.webp)

### Transparência matemática

A aba **Passo a passo** expõe as matrizes, as soluções ideais, as distâncias e os coeficientes calculados pela API. Os valores intermediários não são arredondados pelo motor; a formatação é aplicada na apresentação.

![Memória de cálculo na etapa de soluções ideais, com valores por critério e explicação do procedimento](docs/images/memoria-calculo.webp)

## Reprodução científica — UFPE

O artigo base é **Nascimento, Almeida-Filho e Palha (2023)**, *A TOPSIS-Based Decision Model to Establish Priorities for Sequencing the Design of Construction Projects in the Public Sector*, publicado em **Mathematical Problems in Engineering**. [DOI: 10.1155/2023/1414294](https://doi.org/10.1155/2023/1414294).

O estudo aplica TOPSIS à priorização da elaboração de projetos de infraestrutura da UFPE. A aplicação mantém as entradas científicas separadas dos resultados publicados: a matriz corresponde à Tabela 9; o ranking usado como referência de validação corresponde à Tabela 11.

| Indicador confirmado nas fixtures e nos testes | Resultado |
| --- | --- |
| Projetos e critérios | 15 projetos × 8 critérios |
| Direções | 5 critérios de maximização e 3 de minimização |
| Pesos originais | Iguais: 0,125 (12,5%) por critério |
| Posições reproduzidas | 15 de 15 |
| Tolerância absoluta dos coeficientes | 0,00001, sem tolerância relativa adicional |
| Desvio absoluto máximo | Aproximadamente 0,000004247974, no projeto P15 |

A tolerância é um **parâmetro de validação da aplicação** para comparação com os coeficientes publicados com cinco casas decimais. Ela não altera as fórmulas, as entradas ou os resultados calculados.

As fontes versionadas são [matriz UFPE](backend/data/original/ufpe_matrix.csv), [critérios e pesos](backend/data/original/ufpe_criteria.csv) e [ranking publicado](backend/data/expected/ufpe_ranking.csv). Os resultados publicados são oráculos de teste e dados de comparação; nunca substituem o cálculo do motor. A comparação científica na interface é habilitada somente para o cenário original inalterado.

**Reprodução e extensões:** a reprodução cobre o estudo completo com direções e pesos originais. Pesos ROC, configuração de decisões próprias, visualizações, exportações e simulações com sementes são recursos desenvolvidos pela equipe. As simulações da aplicação não constituem reprodução exata da Tabela 12 do artigo.

![Página Estudo UFPE, com contextualização da priorização de infraestrutura e matriz dos 15 projetos e oito critérios](docs/images/estudo-ufpe.webp)

## Arquitetura e tecnologias

O frontend envia requisições a `/api/*`. O Next.js encaminha essas chamadas ao FastAPI por um proxy configurado em `next.config.ts`. O **backend é a fonte oficial de todos os cálculos matemáticos**, incluindo TOPSIS, pesos ROC e simulações; também valida CSV e gera os relatórios PDF.

```mermaid
flowchart LR
    U[Usuário] --> F[Frontend Next.js]
    F <--> L[(LocalStorage do navegador)]
    F -->|/api/* - proxy| A[API FastAPI]
    A --> M[Motor TOPSIS - NumPy]
    M --> R[Ranking e memória de cálculo]
    R --> A
    A -->|JSON ou PDF| F
    F --> V[Tabelas, gráficos e exportação CSV]
```

| Camada | Tecnologias e versões declaradas |
| --- | --- |
| Frontend | Next.js 16.5.0; React 19.3.1; TypeScript 6.0.3; Tailwind CSS 4.3.5. |
| Backend | Python; FastAPI 0.165.1; NumPy 2.5.5; Pydantic 2.14.4; ReportLab 4.4.9; Uvicorn 0.55.0. |
| Verificação | Pytest 9.2.0; testes nativos do Node.js; ESLint 9.39.5; TypeScript e build Next.js. |

Versões conferidas em [package.json](frontend/package.json), [package-lock.json](frontend/package-lock.json) e [requirements.txt](backend/requirements.txt). Os gráficos são implementados com componentes React, HTML e SVG.

A decisão editável, as etapas confirmadas e o último resultado válido são armazenados no **LocalStorage** do navegador, com esquema versionado. Se esse recurso estiver indisponível, o usuário recebe um aviso e pode continuar na sessão atual. Não há banco de dados, autenticação ou sincronização entre dispositivos.

### Estrutura do repositório

```text
.
├── README.md
├── frontend/
│   ├── src/
│   │   ├── app/              # Home, decisão, resultados, estudo e metodologia
│   │   ├── components/       # Interface, gráficos e memória de cálculo
│   │   └── lib/              # Contratos da API, estado local e exportação CSV
│   ├── public/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── main.py              # API FastAPI
│   ├── models.py            # Contratos e validação
│   ├── topsis.py            # Motor TOPSIS clássico
│   ├── examples.py          # Carregamento das entradas científicas
│   ├── scenarios.py         # ROC e simulações
│   ├── decision_csv.py      # Importação e validação CSV
│   ├── report.py            # Geração de PDF
│   ├── tests/
│   ├── data/
│   │   ├── original/        # Entradas científicas (fonte única)
│   │   └── expected/        # Resultados publicados para comparação
│   ├── vercel.json         # Inclusão explícita dos CSVs na função Python
│   └── requirements.txt
└── docs/
    └── images/              # Cinco capturas utilizadas neste README
```

## Instalação e execução local

### Pré-requisitos

- Git.
- **Node.js 22.18 ou superior**, conforme `engines` do frontend, e npm.
- **Python 3.12 ou superior**, compatível com o requisito da versão fixada do NumPy, com `pip` e suporte a `venv`.

A regressão descrita abaixo foi executada com Node.js 24.20.0 e Python 3.12.3. Os comandos de terminal usam Bash; no Windows, a ativação do ambiente virtual está indicada separadamente.

### 1. Clonar o repositório

```bash
git clone https://github.com/Pedrocavalcantip/topsis-web.git
cd topsis-web
```

Os passos seguintes partem da raiz que contém `frontend/` e `backend/`. Mantenha os CSVs somente em `backend/data/`: a API resolve os caminhos a partir de `examples.py`, independentemente do diretório de execução. O frontend lê essa mesma fonte em `../backend/data/`, sem copiar os arquivos.

### 2. Preparar e iniciar o backend

No primeiro terminal:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

No PowerShell, use `python -m venv .venv` e ative com `.venv\Scripts\Activate.ps1` em lugar de `source .venv/bin/activate`.

### 3. Preparar e iniciar o frontend

No segundo terminal, a partir da raiz do repositório:

```bash
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

A única variável de ambiente da aplicação é definida no frontend:

```dotenv
API_BASE_URL=http://127.0.0.1:8000
```

Esse é também o endereço padrão do proxy. `API_BASE_URL` é lida pelo servidor Next.js; reinicie o processo após alterá-la e refaça o build se estiver executando em produção. O backend não exige arquivo `.env` na configuração atual. Não versione `.env.local`.

### Endereços locais

| Serviço | Endereço |
| --- | --- |
| Aplicação | [http://localhost:3000](http://localhost:3000) |
| API | [http://127.0.0.1:8000](http://127.0.0.1:8000) |
| Verificação da API | [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) |
| Swagger UI | [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) |
| ReDoc | [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc) |
| Esquema OpenAPI | [http://127.0.0.1:8000/openapi.json](http://127.0.0.1:8000/openapi.json) |

Com as portas livres, esses são os endereços esperados. Se o Next.js escolher outra porta, use o endereço informado no terminal.

Para executar o frontend em modo de produção local:

```bash
cd frontend
npm run build -- --webpack
npm run start
```

O script `npm run build` utiliza Turbopack por padrão. Nesta regressão, essa opção falhou por uma restrição de criação de processo/abertura de porta no ambiente; o build com `--webpack` foi executado e aprovado.

### API implementada

| Método | Rota no FastAPI | Uso |
| --- | --- | --- |
| GET | `/health` | Estado da API. |
| GET | `/exemplos/ufpe` | Entradas do estudo completo 15 × 8. |
| GET | `/exemplos/p1-p6-p8` | Entradas do exemplo didático 3 × 3. |
| POST | `/topsis` | Cálculo, ranking e intermediários das seis etapas. |
| POST | `/csv/validar` | Validação de CSV com localização dos erros. |
| POST | `/pesos/ordenacao` | Cálculo de pesos ROC. |
| POST | `/sensibilidade` | Simulação de cenários de pesos. |
| POST | `/exportar/pdf` | Geração do relatório PDF. |

O contrato de `/topsis` recebe `alternatives`, `criteria`, `matrix`, `directions` e `weights`. Consulte o Swagger UI para os corpos e respostas completos. Entradas inválidas retornam HTTP 422; exemplos desconhecidos retornam 404.

## Como utilizar

1. Acesse **Nova decisão** (`/decisao`).
2. Comece uma decisão própria, carregue um exemplo ou importe um arquivo CSV diretamente em Nova decisão.
3. Defina os critérios, suas unidades e direções de preferência: maximizar ou minimizar.
4. Informe o desempenho de cada alternativa na matriz de avaliação.
5. Configure pesos iguais, manuais ou por ordenação ROC. Os pesos manuais devem somar 100%.
6. Confirme as etapas e calcule o ranking.
7. Consulte o ranking, a memória em **Passo a passo** e a aba **Gráficos**.
8. Explore **Sensibilidade** para ajustar pesos ou simular cenários com semente definida.
9. Use **Exportar** para baixar os resultados em CSV ou PDF.

### Exemplo mínimo de CSV

Salve o conteúdo abaixo em um arquivo UTF-8 com extensão `.csv`:

```csv
Alternativa;Impacto (max);Risco à segurança (max);Custo [R$] (min)
P1;3;1;10000
P6;5;3;90000
P8;3;4;20000
```

A primeira coluna identifica a alternativa; as demais contêm números finitos. O cabeçalho aceita unidade entre colchetes e direção `(max)` ou `(min)`. O importador aceita ponto e vírgula com vírgula decimal, ou vírgula com ponto decimal, incluindo campos entre aspas. Não use separadores de milhar nem deixe avaliações vazias. Erros são indicados por linha e coluna. Após importar, revise critérios e direções e configure os pesos; a importação começa com pesos iguais.

### Carregar o estudo UFPE

Acesse **Estudo UFPE** (`/estudo-ufpe`) e use a ação de carregar o estudo na nova decisão; também é possível escolher o estudo completo no formulário. Mantenha os 15 projetos, os oito critérios, as direções originais e os pesos de 12,5%, confirme as três etapas e calcule. Na aba de ranking, confira a comparação entre os resultados calculados e publicados. Alterações nas entradas desabilitam essa comparação com o cenário original.

O exemplo do seminário é uma opção separada: **P1/P6/P8**, com três critérios e pesos iguais.

## Metodologia TOPSIS

Considere $m$ alternativas, $n$ critérios, a matriz $X=(x_{ij})$ e pesos $w_j \geq 0$ com $\sum_{j=1}^{n} w_j=1$.

1. **Matriz de decisão:** organize as alternativas nas linhas e os critérios nas colunas de $X$, com as respectivas direções e pesos.
2. **Normalização vetorial:** calcule $r_{ij}$ para tornar as escalas comparáveis.

   $$r_{ij}=\frac{x_{ij}}{\sqrt{\sum_{i=1}^{m}x_{ij}^{2}}}$$

3. **Ponderação:** aplique a importância de cada critério.

   $$v_{ij}=w_j r_{ij}$$

4. **Soluções ideais:** para maximização, $v_j^+=\max_i v_{ij}$ e $v_j^-=\min_i v_{ij}$. Para minimização, $v_j^+=\min_i v_{ij}$ e $v_j^-=\max_i v_{ij}$.
5. **Distâncias euclidianas:** calcule a distância de cada alternativa aos dois ideais.

   $$D_i^+=\sqrt{\sum_{j=1}^{n}(v_{ij}-v_j^+)^2},\qquad D_i^-=\sqrt{\sum_{j=1}^{n}(v_{ij}-v_j^-)^2}$$

6. **Coeficiente de proximidade e classificação:** ordene os coeficientes em ordem decrescente.

   $$C_i=\frac{D_i^-}{D_i^++D_i^-}$$

Quando definido, $C_i$ pertence a $[0,1]$; valores maiores indicam maior proximidade relativa da solução ideal positiva. **O coeficiente não representa uma probabilidade de sucesso.** Colunas inteiramente zeradas são normalizadas como zero; critérios constantes não discriminam alternativas. O tratamento de ideais coincidentes está descrito nas limitações.

### Exemplo didático do seminário

| Projeto | Impacto | Risco à segurança | Custo |
| --- | ---: | ---: | ---: |
| P1 | 3 | 1 | 10000 |
| P6 | 5 | 3 | 90000 |
| P8 | 3 | 4 | 20000 |

Direções, respectivamente: **maximizar, maximizar e minimizar**. O risco à segurança é maximizado porque representa a necessidade de priorizar a intervenção. Pesos: **1/3 para cada critério**, sem arredondamento intermediário.

| Posição | Projeto | Coeficiente, com seis casas decimais |
| --- | --- | ---: |
| 1 | P8 | 0,747373 |
| 2 | P1 | 0,565544 |
| 3 | P6 | 0,359644 |

A [fixture didática](backend/data/original/ufpe_p1_p6_p8.csv) constitui um **novo problema de decisão 3 × 3**, distinto do estudo completo 15 × 8. Sua normalização é recalculada com as três alternativas e os três critérios; os coeficientes do estudo completo não são reutilizados.

## Validação e qualidade

Regressão executada em **09/12/2026**, após mover a fonte única dos CSVs para `backend/data/`:

| Verificação | Resultado |
| --- | --- |
| Testes backend | 192 aprovados |
| Testes frontend | 45 aprovados |
| Total de testes | 237 aprovados |
| Lint | Aprovado |
| TypeScript | Aprovado |
| Build de produção com Webpack | Aprovado |

O total representa quantidade de testes, **não percentual de cobertura de código**. O backend emitiu dois avisos de descontinuação de dependências (OpenTelemetry e integração TestClient/httpx); nenhum teste falhou. Nesta regressão foi usado Webpack; o TestClient e o build precisaram executar fora do sandbox local. A limitação histórica com Turbopack está descrita na instalação.

As verificações incluem reprodução UFPE 15 × 8; exemplo didático 3 × 3 com expressões analíticas independentes; fornecedores 3 × 3; Atlas/Boreal/Cais; PDF de notebooks 5 × 5; estabilidade numérica em escalas extremas; pesos zero e subnormais; empates e ideais coincidentes; sensibilidade e simulações determinísticas; importação CSV, exportações CSV/PDF e persistência local.

### Comandos de verificação

Na raiz do repositório, com o ambiente Python já preparado:

```bash
cd backend
source .venv/bin/activate
python -m pytest
```

Em outro terminal, a partir da raiz:

```bash
cd frontend
npm test
npm run lint
npm run typecheck
npm run build -- --webpack
```

## Limitações e interpretação

- O motor implementa **TOPSIS clássico com normalização vetorial**. Fuzzy TOPSIS aparece na fundamentação, mas não é implementado.
- A qualidade da recomendação depende das avaliações e preferências fornecidas. Mudanças nas alternativas, critérios ou pesos podem alterar o ranking, inclusive por reversão de ranking.
- Os cálculos usam `float64` e estão sujeitos aos seus limites de representação. A normalização reescala as colunas e as distâncias usam normas estáveis, sem alterar a formulação clássica nem arredondar intermediários.
- Pesos positivos subnormais (`0 < peso < 2.2250738585072014e-308`) são explicitamente rejeitados, inclusive se gerados em simulações. Pesos zero são aceitos. A soma dos pesos admite tolerância absoluta de `1e-9`, sem renormalização silenciosa das entradas manuais.
- As proporções das contribuições por critério reescalonam os deltas antes de elevar ao quadrado, reduzindo perdas por underflow. Termos quadráticos brutos e frações abaixo do limite representável ainda podem perder precisão; não há aritmética de precisão arbitrária.
- Se os ideais coincidirem nos critérios ponderados, o coeficiente é indefinido ($0/0$): a API retorna `status="indistinguishable"`, coeficientes `null` e posição 1 compartilhada. A ordem de entrada serve apenas para exibição.
- Empates numéricos usam diferença absoluta de até `1e-12` em relação ao maior coeficiente do grupo, com classificação de competição (`1, 1, 3`). O arredondamento visual não define os empates.
- As simulações perturbam pesos e registram frequências de posições, **sem representar probabilidades reais de sucesso**. Os parâmetros e a semente permitem repetir os cenários no mesmo ambiente de cálculo.
- A persistência é local ao navegador, sem sincronização entre dispositivos; limpar os dados do navegador pode apagar a decisão salva.
- O limite de priorização é um **corte no ranking**, não uma otimização de orçamento ou recursos. Um empate na fronteira é sinalizado, sem desempate arbitrário para preencher as vagas.

## Referências científicas

**Artigo base:** Nascimento, Almeida-Filho e Palha (2023). *A TOPSIS-Based Decision Model to Establish Priorities for Sequencing the Design of Construction Projects in the Public Sector*. Mathematical Problems in Engineering. [DOI: 10.1155/2023/1414294](https://doi.org/10.1155/2023/1414294).

As demais referências seguem a fundamentação disponível na página **Metodologia** (`/sobre`):

- Hwang, C.-L.; Yoon, K. (1981). *Multiple Attribute Decision Making: Methods and Applications — A State-of-the-Art Survey*. [DOI](https://doi.org/10.1007/978-3-642-48318-9).
- Hwang, C.-L.; Lai, Y.-J.; Liu, T.-Y. (1993). *A new approach for multiple objective decision making*. [DOI](https://doi.org/10.1016/0305-0548(93)90109-V).
- Chen, C.-T. (2000). *Extensions of the TOPSIS for group decision-making under fuzzy environment*. Extensão fuzzy, não implementada. [DOI](https://doi.org/10.1016/S0165-0114(97)00377-1).
- Nădăban, S.; Dzitac, S.; Dzitac, I. (2016). *Fuzzy TOPSIS: A General View*. Revisão de extensões fuzzy, não implementadas. [DOI](https://doi.org/10.1016/j.procs.2016.07.088).
- Madanchian, M.; Taherdoost, H. (2023). *A comprehensive guide to the TOPSIS method for multi-criteria decision making*. [DOI](https://doi.org/10.54517/ssd.v1i1.2220).

## Deploy

| Serviço | Endereço público |
| --- | --- |
| Frontend | [topsis-web-one.vercel.app](https://topsis-web-one.vercel.app) |
| Backend | [topsis-backend.vercel.app](https://topsis-backend.vercel.app) |

Backend publicado com **Root Directory = `backend`** e framework FastAPI.

Os CSVs ficam dentro do Root Directory, em `backend/data/`. O arquivo [backend/vercel.json](backend/vercel.json) declara `includeFiles: "data/**/*.csv"` para a função `main.py`, incluindo entradas e resultados publicados no pacote de execução. A resolução em [examples.py](backend/examples.py) usa `Path(__file__).resolve().parent`; não depende de `/var/data`, do diretório atual ou de arquivos externos à raiz do backend. Esse empacotamento segue a [configuração de funções da Vercel](https://vercel.com/docs/project-configuration/vercel-json#functions).

Para o frontend, configure **Root Directory = `frontend`**, habilite a inclusão de arquivos externos ao Root Directory (para ler `backend/data/`) e defina `API_BASE_URL=https://topsis-backend.vercel.app`. Use `npm run build -- --webpack` como Build Command.

Backend validado em **09/12/2026**: [/health](https://topsis-backend.vercel.app/health), [/docs](https://topsis-backend.vercel.app/docs), [/exemplos/ufpe](https://topsis-backend.vercel.app/exemplos/ufpe) e [/exemplos/p1-p6-p8](https://topsis-backend.vercel.app/exemplos/p1-p6-p8) responderam HTTP 200. O cálculo via `POST /topsis` também respondeu HTTP 200 e confirmou o ranking didático P8 → P1 → P6.

Frontend confirmado no navegador em **09/12/2026**. A página inicial e o proxy nas rotas `/api/health`, `/api/exemplos/ufpe` e `/api/exemplos/p1-p6-p8` responderam HTTP 200. O cálculo integrado via `POST /api/topsis` também respondeu HTTP 200 e confirmou o mesmo ranking e coeficientes do backend.

## Autores

**Pedro Cavalcanti e Felipe Coutinho**  
Centro de Informática — Universidade Federal de Pernambuco  
Sistemas de Apoio à Decisão — CIN0192 · 2026.2
