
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

[Sobre](#sobre-o-projeto) · [Funcionalidades](#funcionalidades) · [Demonstração](#demonstração) · [Estudo UFPE](#reprodução-científica--ufpe) · [Instalação](#instalação-e-execução-local) · [Como utilizar](#como-utilizar) · [Deploy](#deploy)

## Sobre o projeto

O **Topsis** é uma aplicação Web que utiliza o TOPSIS clássico (*Technique for Order Preference by Similarity to Ideal Solution*) para auxiliar na resolução de problemas de decisão multicritério. Permite comparar alternativas considerando critérios, direções de preferência e pesos definidos pelo usuário, sem exigir conhecimento matemático prévio.

O projeto foi desenvolvido na **Universidade Federal de Pernambuco (UFPE)**, **Centro de Informática (CIn)**, para a disciplina **Sistemas de Apoio à Decisão — CIN0192**, no semestre **2026.2**, por **Pedro Cavalcanti e Felipe Coutinho**.

## Funcionalidades

- Criação de decisões com critérios e alternativas personalizados.
- Configuração de critérios de maximização e minimização, com pesos iguais, manuais ou por ordenação ROC.
- Cálculo do ranking pelo método TOPSIS, com memória de cálculo e visualizações gráficas.
- Análise de sensibilidade, simulação de cenários e limite de priorização.
- Reprodução do estudo científico da UFPE e exemplo didático do seminário.
- Importação de dados em CSV e exportação de resultados em CSV e PDF.
- Interface responsiva e armazenamento local das decisões.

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

O projeto tem como base o artigo **Nascimento, Almeida-Filho e Palha (2023)**, *A TOPSIS-Based Decision Model to Establish Priorities for Sequencing the Design of Construction Projects in the Public Sector*, publicado em **Mathematical Problems in Engineering**.

**Artigo científico:** [https://doi.org/10.1155/2023/1414294](https://doi.org/10.1155/2023/1414294)

O estudo utiliza o método TOPSIS para estabelecer prioridades na elaboração de projetos de infraestrutura da UFPE, considerando 15 alternativas e oito critérios. A aplicação reproduz integralmente a classificação dos 15 projetos, utilizando a matriz de decisão, as direções de preferência e os pesos do estudo original.

Como extensão, o sistema permite criar decisões personalizadas, configurar pesos por ordenação ROC, explorar visualizações gráficas, realizar simulações de sensibilidade e exportar os resultados.

![Página Estudo UFPE, com contextualização da priorização de infraestrutura e matriz dos 15 projetos e oito critérios](docs/images/estudo-ufpe.webp)

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | Next.js, React, TypeScript e Tailwind CSS |
| Backend | Python, FastAPI, NumPy, Pydantic e ReportLab |
| Armazenamento | LocalStorage |
| Hospedagem | Vercel |

O frontend é responsável pela interface e pelas visualizações, enquanto o backend realiza os cálculos matemáticos e a geração dos relatórios PDF. As decisões são armazenadas localmente no navegador, sem necessidade de banco de dados ou autenticação.

## Instalação e execução local

### Pré-requisitos

- Git.
- **Node.js 22.18 ou superior** e npm.
- **Python 3.12 ou superior**, com `pip` e suporte a `venv`.

Os comandos de terminal utilizam Bash. No Windows, a ativação do ambiente virtual está indicada separadamente.

### 1. Clonar o repositório

```bash
git clone https://github.com/Pedrocavalcantip/topsis-web.git
cd topsis-web
```

Os passos seguintes partem da raiz do repositório, que contém os diretórios `frontend/` e `backend/`. Os dados científicos utilizados pela aplicação estão em `backend/data/`.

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

A variável de ambiente responsável pela comunicação com o backend é definida no frontend:

```dotenv
API_BASE_URL=http://127.0.0.1:8000
```

Esse é também o endereço padrão do proxy. Reinicie o processo após alterar a variável e refaça o build se estiver executando em produção. O backend não exige arquivo `.env` na configuração atual. Não versione `.env.local`.

### Endereços locais

| Serviço | Endereço |
| --- | --- |
| Aplicação | [http://localhost:3000](http://localhost:3000) |
| API | [http://127.0.0.1:8000](http://127.0.0.1:8000) |
| Verificação da API | [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) |
| Swagger UI | [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) |

Caso o Next.js utilize outra porta, acesse o endereço informado no terminal.

### Execução em modo de produção

Para executar o frontend em modo de produção local:

```bash
cd frontend
npm run build -- --webpack
npm run start
```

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

A primeira coluna identifica a alternativa; as demais contêm números finitos. O cabeçalho aceita unidade entre colchetes e direção `(max)` ou `(min)`. O importador aceita ponto e vírgula com vírgula decimal, ou vírgula com ponto decimal, incluindo campos entre aspas.

Não use separadores de milhar nem deixe avaliações vazias. Erros são indicados por linha e coluna. Após importar, revise critérios e direções e configure os pesos; a importação começa com pesos iguais.

### Carregar o estudo UFPE

Acesse **Estudo UFPE** (`/estudo-ufpe`) e use a ação de carregar o estudo na nova decisão; também é possível escolher o estudo completo no formulário.

Mantenha os 15 projetos, os oito critérios, as direções originais e os pesos de 12,5%, confirme as três etapas e calcule. Na aba de ranking, confira a comparação entre os resultados calculados e publicados. Alterações nas entradas desabilitam essa comparação com o cenário original.

O exemplo do seminário é uma opção separada: **P1/P6/P8**, com três critérios e pesos iguais.

## Limitações e interpretação

- A aplicação implementa o TOPSIS clássico com normalização vetorial.
- O ranking depende dos critérios, das avaliações e dos pesos fornecidos pelo usuário, podendo sofrer alterações quando essas informações são modificadas.
- Os coeficientes de proximidade e as frequências obtidas nas simulações não representam probabilidades reais de sucesso.
- O limite de priorização estabelece um corte no ranking, não constituindo uma otimização de orçamento ou recursos.
- As decisões são armazenadas localmente no navegador, sem sincronização entre dispositivos.

O sistema tem como finalidade apoiar a tomada de decisão, não substituir o julgamento do decisor.

## Referências científicas

- **Nascimento, Almeida-Filho e Palha (2023).** A TOPSIS-Based Decision Model to Establish Priorities for Sequencing the Design of Construction Projects in the Public Sector. [Artigo base](https://doi.org/10.1155/2023/1414294).
- **Hwang e Yoon (1981).** Multiple Attribute Decision Making: Methods and Applications. [DOI](https://doi.org/10.1007/978-3-642-48318-9).
- **Hwang, Lai e Liu (1993).** A new approach for multiple objective decision making. [DOI](https://doi.org/10.1016/0305-0548(93)90109-V).
- **Chen (2000).** Extensions of the TOPSIS for group decision-making under fuzzy environment. [DOI](https://doi.org/10.1016/S0165-0114(97)00377-1).
- **Nădăban, Dzitac e Dzitac (2016).** Fuzzy TOPSIS: A General View. [DOI](https://doi.org/10.1016/j.procs.2016.07.088).
- **Madanchian e Taherdoost (2023).** A comprehensive guide to the TOPSIS method for multi-criteria decision making. [DOI](https://doi.org/10.54517/ssd.v1i1.2220).

A fundamentação do método e a apresentação das suas etapas matemáticas estão disponíveis na página [Metodologia](https://topsis-web-one.vercel.app/sobre). As extensões fuzzy são abordadas na fundamentação teórica, mas não são implementadas pelo sistema.

## Deploy

O frontend e o backend estão publicados na Vercel.

| Serviço | Endereço público |
|[topsis-web-one.vercel.app](https://topsis-web-one.vercel.app) |

## Autores

**Pedro Cavalcanti e Felipe Coutinho**  
Centro de Informática — Universidade Federal de Pernambuco  
Sistemas de Apoio à Decisão — CIN0192 · 2026.2
