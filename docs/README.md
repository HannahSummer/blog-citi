# Documentação do Blog do CITi

Guias para quem escreve, revisa, cuida dos contatos e mantém o blog. Para rodar o projeto e ver os comandos, comece pelo [README da raiz](../README.md).

## Por onde começar

| Você vai… | Leia |
|---|---|
| Assumir o blog | [13 — Rotina e repasse](13-ROTINA-E-REPASSE.md) |
| Aprovar notícias | [02 — Notícias](02-NOTICIAS.md) |
| Cuidar dos contatos | [05 — Diagnóstico e leads](05-DIAGNOSTICO-E-LEADS.md) |
| Montar e enviar a newsletter | [15 — Newsletter](15-NEWSLETTER.md) |
| Escrever artigos | [11 — Como criar artigo](11-COMO-CRIAR-ARTIGO.md) e [01 — Guia de conteúdo](01-GUIA-DE-CONTEUDO.md) |
| Mexer no código ou no deploy | [12 — Backend e deploy](12-BACKEND-E-DEPLOY.md) e [14 — Testes](14-TESTES.md) |

## Índice

| Documento | Para quem | O que responde |
|---|---|---|
| [01 — Guia de conteúdo](01-GUIA-DE-CONTEUDO.md) | Quem escreve e publica | Campos de um artigo, qual chamada usar no fim, checklist de publicação, briefing |
| [02 — Notícias](02-NOTICIAS.md) | Curadoria | Regras editoriais, painel de aprovação e rotina semanal (todas as notícias ficam no banco) |
| [03 — Radar automático](03-RADAR-AUTOMATICO.md) | Curadoria + dev | Fontes por tema, copy com o Claude, configuração e agendamento |
| [04 — Estratégia editorial](04-ESTRATEGIA-EDITORIAL.md) | Marketing, Gerente, CRO | Mapa de conteúdo, temas prioritários, pautas, como pesquisar e priorizar |
| [05 — Diagnóstico e leads](05-DIAGNOSTICO-E-LEADS.md) | Comercial + dev | Como o diagnóstico funciona, contatos no painel, Kanban, newsletter, apagar contato (LGPD) |
| [08 — Template de post](08-TEMPLATE-DE-POST.md) | Quem escreve | Modelo de arquivo de artigo para copiar |
| [11 — Como criar artigo](11-COMO-CRIAR-ARTIGO.md) | Quem escreve | Publicar pelo painel ou pelo terminal, campos, capas e a conferência de SEO com o Yoast |
| [12 — Backend e deploy](12-BACKEND-E-DEPLOY.md) | Dev | API (NestJS), banco (Postgres), variáveis, Coolify, Vercel, editoras, migrações e backups |
| [13 — Rotina e repasse](13-ROTINA-E-REPASSE.md) | Todo mundo que assume o blog | Rotina semanal, acessos, entrada e saída de pessoas, onde está cada coisa |
| [14 — Testes](14-TESTES.md) | Quem mexe no código | O que cada teste cobre e quando rodar |
| [15 — Newsletter](15-NEWSLETTER.md) | Conteúdo + dev | Montar, testar e enviar a newsletter pelo painel; cancelamento (LGPD); configurar o SMTP |
| [BACKLOG](BACKLOG.md) | Produto | Ideias e melhorias para as próximas fases |
| [CONTEXTO](CONTEXTO.md) | Quem chega no projeto | Contexto do CITi e do blog |

## Como o blog funciona (visão geral)

```
LinkedIn / Instagram ──► Artigo ou notícia no blog ──► Chamada no fim ──► Newsletter ou Diagnóstico ──► Comercial
      (vitrine)              (aprofundamento)             (captura)          (relacionamento / lead)
```

Onde cada tipo de conteúdo mora:

| Conteúdo | Onde fica | Como publicar |
|---|---|---|
| Artigos | `src/content/posts/` (um `.md` por artigo) | Painel → Artigos, ou commit no repositório |
| Momentos do "Sobre" | `src/content/momentos/` e fotos em `public/images/sobre/` | Commit no repositório |
| Notícias | Banco de dados (Postgres) | Painel → Notícias (o radar sugere, a curadoria aprova) |
| Contatos e newsletter | Banco de dados | Chegam sozinhos pelo site; ficam em Painel → Contatos |
| Textos fixos (menu, Home, Sobre) | `src/config/site.ts` e `src/config/sobre.ts` | Commit no repositório |
| Temas e subtemas | `src/data/categorias.ts` e `src/data/subtemas.ts` | Commit (e publicar site e API) |
| Relatórios do radar | `radar/relatorios/` (fora do Git, não aparecem no site) | Gerados por `npm run radar` |

## Papéis

Uma pessoa pode acumular mais de um papel, mas cada papel precisa de um nome.

| Papel | Responsabilidade | Quem |
|---|---|---|
| Dona do blog / editora | Calendário, pautas, padrão de qualidade, métricas | Hannah |
| Autores / SMEs | Escrevem ou são entrevistados sobre o tema | _definir por pauta_ |
| Revisão técnica | Confere se o conteúdo técnico está correto | _definir_ |
| Revisão editorial e SEO | Texto, checklist de publicação, links internos, `npm run seo` | Marketing |
| Aprovação | Valida antes de publicar (obrigatório nos primeiros 60 dias) | Gerente e CRO |
| Curadoria de notícias | Rotina semanal do radar | _definir_ |
| Manutenção técnica | Deploy, build, dependências, integrações | Dev |

## Fluxo de um artigo

`Pauta → Briefing → Rascunho → Revisão técnica → Revisão editorial e SEO (Yoast) → Aprovação → Publicação → Distribuição (com UTM) → Leitura de métricas em 30 dias`

Ritmo atual: **3 artigos por semana, um de cada tema** (Negócios, Soluções e Gestão), publicados na segunda.

## Rotina

| Quando | O quê | Responsável |
|---|---|---|
| Segunda, 8h | Radar roda sozinho e envia as sugestões ao painel (`/blog/admin/noticias`) | Automático |
| Segunda a terça | Curadoria revisa e aprova de 3 a 5 notícias | Curadoria |
| Segunda | Publicação dos 3 artigos da semana | Editora |
| Toda semana | Contatos novos e Kanban | Comercial |
| Mensal | Métricas no painel e revisão com o Comercial (leads por artigo) | Editora + Comercial |
| Trimestral | Revisão do mapa editorial e das palavras-chave do radar | Marketing |

## Pendências que afetam esta documentação

- Domínio definitivo (`blog.citi.org.br`): quando sair, atualizar os endereços no [README da raiz](../README.md) e no [guia 12](12-BACKEND-E-DEPLOY.md).
- Juntar as branches de deploy na `main`: quando acontecer, atualizar "Como uma mudança chega ao site" no README e no [guia 13](13-ROTINA-E-REPASSE.md).
- SEO técnico: o site é uma SPA; a prévia de links no LinkedIn e a indexação podem melhorar com geração estática das páginas.
- Integração dos leads com um CRM e política de privacidade publicada.
