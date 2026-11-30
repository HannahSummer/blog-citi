<div align="center">

<img src="public/assets/logo-citi.png" alt="CITi" width="120" />

# Blog do CITi

**Ideias que movem negócios. Tecnologia que aproxima pessoas.**

Blog institucional do CITi, a empresa júnior de tecnologia do Centro de Informática da UFPE.
Artigos, radar semanal de notícias, diagnóstico digital para empresas e a história do CITi.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Coolify](https://img.shields.io/badge/deploy-Coolify-6B16ED)
![Vercel](https://img.shields.io/badge/site-Vercel-000000?logo=vercel&logoColor=white)

[No ar](#-onde-está-no-ar) · [Sem mexer em código](#-para-quem-não-mexe-em-código) · [Rodar o projeto](#-rodar-o-projeto) · [Comandos](#%EF%B8%8F-comandos) · [Estrutura](#-estrutura) · [Documentação](#-documentação) · [Vai assumir o blog?](docs/13-ROTINA-E-REPASSE.md)

</div>

---

## 🌐 Onde está no ar

| O quê | Endereço | Hospedagem |
| --- | --- | --- |
| **Site** | https://blog-citi.vercel.app/blog | Vercel (HTTPS grátis) |
| **Site** | http://citi.blog.204.168.181.94.sslip.io/blog | Coolify (servidor do CITi) |
| **API** | https://api.citi.blog.204.168.181.94.sslip.io/api/saude | Coolify |
| **Painel interno** | `/blog/admin` em qualquer um dos dois sites | precisa de conta de editora |

Os dois sites usam **a mesma API e o mesmo banco**: uma notícia aprovada ou um contato apagado num endereço aparece igual no outro.
Os endereços `sslip.io` são temporários. Quando o domínio do CITi (por exemplo, `blog.citi.org.br`) estiver pronto, é só trocar no Coolify e na Vercel ([passo a passo](docs/12-BACKEND-E-DEPLOY.md)).

## ✨ O que tem no blog

| Área | Rota | O que faz |
| --- | --- | --- |
| **Home** | `/blog` | Artigo em destaque, os três pilares do "Nosso jeito", temas, radar com globo e "Sobre o CITi" |
| **Artigos** | `/blog/artigos` | Artigos em Markdown, filtráveis por tema e subtema, com capas geradas, checklists clicáveis e tabelas |
| **Notícias** | `/blog/noticias` | Radar semanal: o leitor gira o globo e lê as notícias de cada continente |
| **Diagnóstico** | `/blog/diagnostico` | Quiz de 6 perguntas com resultado em gráfico de radar e formulário de contato |
| **Sobre o CITi** | `/blog/sobre` | Momentos do CITi (eventos, conquistas e projetos) com galerias de fotos |
| **Painel interno** | `/blog/admin` | Só para editoras. Menu lateral com quatro seções (abaixo) |

O painel interno tem:

| Seção | Para quê |
| --- | --- |
| **Notícias** (`/blog/admin/noticias`) | Revisar, editar, aprovar ou rejeitar as sugestões do radar; cadastrar notícia à mão |
| **Contatos** (`/blog/admin/leads`) | Pessoas que fizeram o diagnóstico ou assinaram a newsletter; Kanban de acompanhamento; planilhas CSV; **Apagar contato** (LGPD) |
| **Artigos** (`/blog/admin/artigos`) | Escrever e publicar um artigo sem abrir o código (vira um commit no GitHub) |
| **Métricas** (`/blog/admin/metricas`) | Visitas, páginas mais lidas e de onde vieram os leitores, sem cookies |

Temas fixos do blog:

| Negócios | Soluções | Gestão |
| --- | --- | --- |
| Marketing · Vendas | Dados · Desenvolvimento · Inovação · Experiência do cliente | Gestão empresarial · Big techs · Finanças |

## 🧱 Como funciona

```
                     ┌── Vercel (site) ──┐
 visitante ──────────┤                   ├──► API (NestJS, Coolify) ──► Postgres (Coolify)
                     └── Coolify (site) ─┘            ▲
                                                      │ sugestões de notícias (toda segunda)
   artigos e momentos em Markdown                     │
   no repositório (publicar = commit)       Radar semanal (GitHub Actions + Claude)
```

- **Site** (`src/`): tudo o que o visitante vê. **Artigos** e **momentos** do "Sobre" são arquivos Markdown no repositório; publicar é fazer um commit.
- **API** (`api/`): recebe diagnósticos e inscrições na newsletter, guarda **as notícias** (todas ficam no banco desde nov/2026), as contas de editora e as métricas, e atende o painel.
- **Radar** (`scripts/radar/`): toda segunda às 8h coleta notícias de 25 fontes, pede a copy ao Claude e envia as sugestões ao painel como **pendentes**. Nada vai ao ar sem revisão humana.

## 🙋 Para quem não mexe em código

Quase toda a rotina do blog é feita pelo navegador:

| Quero… | Onde |
| --- | --- |
| Aprovar as notícias da semana | Painel → **Notícias** ([guia](docs/02-NOTICIAS.md)) |
| Ver e responder quem pediu contato | Painel → **Contatos** ([guia](docs/05-DIAGNOSTICO-E-LEADS.md)) |
| Publicar um artigo | Painel → **Artigos** → **Novo artigo** ([guia](docs/11-COMO-CRIAR-ARTIGO.md)) |
| Saber o que está sendo lido | Painel → **Métricas** |
| Apagar os dados de alguém (pedido de LGPD) | Painel → **Contatos** → abrir a pessoa → **Apagar contato** |
| Saber a rotina da semana e os acessos | [Rotina e repasse](docs/13-ROTINA-E-REPASSE.md) |

A conta de editora é criada por quem cuida da API ([como criar](docs/12-BACKEND-E-DEPLOY.md#editoras)).

## 🚀 Rodar o projeto

Você precisa do **Node.js 20+**, do **Git** e do **Docker Desktop** aberto.

```bash
git clone https://github.com/HannahSummer/blog-citi.git
cd blog-citi
npm install
docker compose up -d --build
```

| Serviço | Endereço |
| --- | --- |
| Site | http://localhost:5173/blog |
| Painel | http://localhost:5173/blog/admin |
| API | http://localhost:3000/api/saude |
| Postgres | `localhost:5433` (usuário `citi`, senha `citi`, banco `blog_citi`) |

O banco local é só seu: começa vazio (com as notícias trazidas pela migração) e não tem nada a ver com a produção.

Para entrar no painel local, crie uma editora (a senha precisa ter pelo menos 12 caracteres):

```bash
docker compose exec api npm run editora -- criar voce@citi.org.br "uma senha de teste longa"
```

<details>
<summary><b>Trazer notícias novas para a curadoria local</b></summary>

```bash
npm run radar            # só coleta e gera um relatório em radar/relatorios/ (sem custo)
npm run radar:semanal    # coleta, escreve com o Claude e envia ao painel
```

O `radar:semanal` precisa de `ANTHROPIC_API_KEY`, `API_URL=http://localhost:3000` e `RADAR_TOKEN` (o local está no `docker-compose.yml`) no `.env`. Veja [03 · Radar automático](docs/03-RADAR-AUTOMATICO.md).

</details>

<details>
<summary><b>Instalei ou alguém adicionou um pacote e o site local deu erro</b></summary>

O site e a API do Docker têm a própria pasta de pacotes. Depois de um `npm install` com pacote novo, rode:

```bash
docker compose exec blog-citi npm install
docker compose restart blog-citi
```

Para reconstruir tudo sem apagar o banco local: `docker compose up -d --build -V`.

</details>

<details>
<summary><b>Só o site, sem Docker</b></summary>

```bash
npm install
npm run dev
```

Sem a API, os formulários funcionam em **modo demonstração** (nada é gravado) e o painel avisa que a API não está configurada.

</details>

<details>
<summary><b>Desligar o ambiente local</b></summary>

```bash
docker compose down        # desliga (os dados do banco local ficam)
docker compose down -v     # desliga e APAGA o banco local
```

</details>

## 🛠️ Comandos

| Comando | Para quê |
| --- | --- |
| `npm run dev` | Site em desenvolvimento, sem Docker |
| `npm run build` | Valida os artigos e gera o site de produção |
| `npm run check` | **Antes de subir qualquer coisa:** tipos, testes e build do site e da API |
| `npm run typecheck` | Confere os tipos do site |
| `npm run api:typecheck` · `npm run api:build` | Confere os tipos e compila a API |
| `npm run test` | Testes do site (regras compartilhadas e conteúdo) |
| `npm run api:test` | Testes de integração da API (usa o banco `blog_citi_teste`) |
| `npm run test:e2e` | Testes de navegador (precisa do `docker compose up -d` no ar) |
| `npm run novo-artigo` | Cria um artigo a partir do modelo ([guia](docs/11-COMO-CRIAR-ARTIGO.md)) |
| `npm run validar-artigos` | Confere os campos, o tamanho e os links dos artigos (roda sozinho no build) |
| `npm run seo` | Nota de **SEO e legibilidade** de cada artigo, com a análise do Yoast ([guia](docs/11-COMO-CRIAR-ARTIGO.md#conferir-o-seo-com-o-yoast)) |
| `npm run seo -- <slug>` | Detalhes de um artigo, com o que melhorar em cada item |
| `npm run capas` | Gera as capas que faltam (precisa do Google Chrome) |
| `npm run radar` | Coleta notícias e gera o relatório da semana, sem chamar o Claude |
| `npm run radar:semanal` | Radar completo: coleta, copy com o Claude e envio ao painel ([guia](docs/03-RADAR-AUTOMATICO.md)) |
| `npm run radar:tipos` | Confere os tipos do radar |

Detalhes dos testes em [14 · Testes](docs/14-TESTES.md).

## 🚢 Como uma mudança chega ao site

Hoje há **duas branches de produção**:

| Branch | Quem publica | O que tem |
| --- | --- | --- |
| `deploy-coolify` | Coolify (site e API) | o projeto completo |
| `deploy-vercel` | Vercel (só o site) | o mesmo da `deploy-coolify` **mais** `vercel.json`, `.vercelignore` e a seção da Vercel no guia de deploy |

A `main` ficou para trás durante a preparação do lançamento. O plano é juntar tudo nela por Pull Request e passar a publicar a partir dela.

Para subir uma mudança:

1. Faça a mudança e rode `npm run check`.
2. Faça o commit na `deploy-coolify` e envie (`git push`).
3. Leve o mesmo commit para a `deploy-vercel` com `git cherry-pick <commit>` e envie. **Não** faça merge da `deploy-coolify` na `deploy-vercel`: isso apagaria os arquivos da Vercel.
4. A Vercel publica sozinha em 1 a 2 minutos. No Coolify, se o Auto Deploy estiver desligado, clique em **Deploy** no recurso do site (e no da API, se ela mudou).

Cuidados:
- Artigos publicados **pelo painel** vão para a branch do `GITHUB_BRANCH` da API (hoje `deploy-coolify`). Para aparecerem na Vercel, leve o commit para a `deploy-vercel`.
- Se o site parecer desatualizado depois do deploy, é cache do navegador: **Ctrl+Shift+R** ou janela anônima.
- Mudou uma variável `VITE_*` (como `VITE_API_URL`)? Faça **Redeploy**: ela é gravada no site durante o build.

## 📁 Estrutura

```
blog-citi/
├── src/                        # site (React)
│   ├── pages/                  # uma página por rota
│   │   └── admin/              # painel: notícias, contatos, artigos e métricas
│   ├── components/
│   │   ├── layout/             # cabeçalho, rodapé, barra inferior do celular, busca e SEO
│   │   ├── home/               # blocos da Home (destaque, pilares, temas, radar)
│   │   ├── blog/               # cards e destaque de artigos
│   │   ├── noticias/           # globo, cards e lista de notícias
│   │   ├── diagnostico/        # quiz, gráfico de radar e formulário
│   │   ├── sobre/              # abertura animada do "Sobre" e seção da Home
│   │   ├── newsletter/         # bloco de inscrição
│   │   ├── painel/             # moldura, menu lateral e login do painel
│   │   └── efeitos/            # fundos animados (canvas)
│   ├── content/                # ✍️ conteúdo em Markdown
│   │   ├── posts/              #    artigos (um arquivo por artigo; o nome vira o endereço)
│   │   └── momentos/           #    momentos do "Sobre o CITi"
│   ├── config/                 # textos e regras: site, sobre, diagnóstico, notícias, artigos
│   ├── data/                   # leitura do Markdown, temas, subtemas e continentes
│   ├── services/               # chamadas à API
│   ├── lib/                    # utilitários (API, datas, CSV, validação, front matter)
│   └── hooks/ · layouts/ · styles/
├── api/                        # API (NestJS + Prisma) · ver docs/12
│   ├── prisma/                 # tabelas e migrações do banco (migração aplicada nunca é editada)
│   ├── src/                    # módulos: diagnósticos, newsletter, notícias, leads, auth, radar, artigos, métricas
│   └── test/                   # testes de integração
├── scripts/
│   ├── radar/                  # radar semanal de notícias
│   ├── capas/                  # gerador das capas dos artigos
│   ├── seo/                    # análise do Yoast (npm run seo)
│   ├── novo-artigo.ts
│   └── validar-artigos.ts
├── e2e/                        # testes de navegador (Playwright)
├── public/
│   ├── images/covers/          # capas dos artigos
│   ├── images/sobre/           # fotos dos momentos
│   └── assets/                 # logo e imagens do site
├── radar/relatorios/           # relatórios do radar (fora do Git)
├── docs/                       # 📚 guias de conteúdo, operação e repasse
├── .github/workflows/          # CI (testes em cada PR) e radar semanal
├── docker/                     # Dockerfile de desenvolvimento e config do nginx
├── Dockerfile                  # site em produção (Coolify)
├── docker-compose.yml          # ambiente local completo
├── docker-compose.coolify.yml  # produção no Coolify (site, API e banco)
└── vercel.json · .vercelignore # só na branch deploy-vercel
```

Algumas regras moram em `src/` e também são usadas pela API: `src/config/diagnostico.ts`, `src/lib/diagnostico-schema.ts`, `src/config/noticias.ts` e `src/data/`. Ao mudá-las, valide e publique **o site e a API**. Detalhes em [12 · Backend e deploy](docs/12-BACKEND-E-DEPLOY.md#regras-compartilhadas).

## 📚 Documentação

| Guia | Para quem |
| --- | --- |
| [13 · Rotina semanal e repasse](docs/13-ROTINA-E-REPASSE.md) | **Comece por aqui** se vai assumir o blog |
| [02 · Notícias](docs/02-NOTICIAS.md) | Curadoria |
| [05 · Diagnóstico e leads](docs/05-DIAGNOSTICO-E-LEADS.md) | Comercial |
| [11 · Como criar um artigo](docs/11-COMO-CRIAR-ARTIGO.md) | Quem escreve (inclui o Yoast) |
| [01 · Guia de conteúdo](docs/01-GUIA-DE-CONTEUDO.md) | Quem escreve e revisa |
| [04 · Estratégia editorial](docs/04-ESTRATEGIA-EDITORIAL.md) | Marketing e gerência |
| [03 · Radar automático](docs/03-RADAR-AUTOMATICO.md) | Curadoria e dev |
| [12 · Backend e deploy](docs/12-BACKEND-E-DEPLOY.md) | Dev: API, banco, variáveis, Coolify, Vercel, backups |
| [14 · Testes](docs/14-TESTES.md) | Quem mexe no código |

Índice completo em [docs/README.md](docs/README.md).

## 🤝 Regras do projeto

- Interface e textos em **português do Brasil**.
- Código em **TypeScript e React** (exceções: SQL e arquivos de configuração).
- **Nada de chaves, tokens ou senhas** no código, nos commits, no chat ou em prints. Elas ficam nas variáveis do Coolify, da Vercel e nos Secrets do GitHub. O `.env` fica fora do Git.
- **Conteúdo editorial** (artigos e notícias) só vai ao ar depois de revisão humana. Resumos próprios, sempre com fonte e link; número só com fonte.
- **Migrações do banco** já aplicadas nunca são editadas: crie uma nova.
- Mudanças pequenas e ligadas ao pedido; siga os padrões que já existem antes de criar outro.

## 📌 Pendências

- [ ] Domínio definitivo (`blog.citi.org.br`) com HTTPS no site do Coolify
- [ ] Juntar `deploy-coolify` na `main` por Pull Request e publicar a partir dela
- [ ] Política de privacidade (link no formulário do diagnóstico)
- [ ] Secrets do radar no GitHub (`ANTHROPIC_API_KEY`, `API_URL`, `RADAR_TOKEN`) e primeira execução pela aba Actions
- [ ] `GITHUB_TOKEN` na API do Coolify para publicar artigos pelo painel (anotar a data de vencimento)
- [ ] Preencher a tabela de acessos em [13 · Rotina e repasse](docs/13-ROTINA-E-REPASSE.md)
- [ ] Escolher a ferramenta de newsletter e a frequência de envio
- [ ] Aviso ao Comercial a cada lead novo (hoje os leads ficam no painel)

---

<div align="center">
Feito com curiosidade pelo <b>CITi</b> · Recife-PE
</div>
