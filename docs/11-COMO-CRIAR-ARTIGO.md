# Como criar um artigo

## Pelo painel (o jeito mais simples)

1. Entre em `/blog/admin/artigos` com a conta de editora e clique em **Novo artigo**.
2. Preencha os campos. Os contadores avisam os limites (título até 65 caracteres; descrição para o Google entre 140 e 160) e o endereço final aparece logo abaixo do título.
3. Escreva o texto em Markdown: `##` para seções, `**negrito**`, `[texto do link](https://...)`. Use **Prévia** para ver como fica.
4. Confira a **Análise Yoast SEO** logo abaixo do texto: as notas de SEO e Legibilidade se atualizam enquanto você escreve, com o que melhorar em cada item. Mire em verde nas duas antes de publicar.
5. Clique em **Publicar artigo**. Ele vai ao ar em cerca de 2 minutos. Se preferir revisar antes, marque **Salvar como rascunho**: o arquivo vai para o GitHub com `draft: true` e não aparece no site.

O painel usa as mesmas regras do build, então um artigo aceito pelo painel não quebra o deploy. Para isso funcionar, a API precisa do token do GitHub ([12 — Backend e deploy](12-BACKEND-E-DEPLOY.md#artigos-pelo-painel)).

## Pelo terminal (para quem mexe no código)

1. Abra o terminal na pasta do projeto.
2. Rode `npm run novo-artigo` e responda às perguntas.
3. Abra o arquivo criado em `src/content/posts/`, escreva o texto e preencha `author` e `cover`.
4. Rode `npm run validar-artigos` e corrija os erros que aparecerem.
5. Veja o resultado em `http://localhost:5173/blog/artigos/<slug>`.
6. Troque `draft: true` para `draft: false` quando estiver pronto.
7. Envie pelo fluxo de Pull Request que o time já usa.

## Conferir o SEO com o Yoast

Todo artigo novo passa pela análise do Yoast antes de ir ao ar: no painel ela aparece sozinha; pelo terminal, rode `npm run seo -- <slug>`. O blog usa a mesma análise do plugin [Yoast SEO](https://yoast.com/) para WordPress (pacote oficial `yoastseo`), adaptada para os artigos em Markdown. O painel e o terminal usam o mesmo código (`src/lib/yoast.ts`), então dão a mesma nota. Ela dá duas notas de 0 a 100, com as cores do plugin: **SEO** (frase-chave, título, meta description, links) e **Legibilidade** (tamanho das frases e parágrafos, subtítulos, palavras de ligação).

```bash
npm run seo                     # resumo de todos os artigos publicados
npm run seo -- <slug>           # detalhes de um artigo, com o que fazer em cada item
```

- A **frase-chave** é a primeira palavra-chave de `palavras_chave`. Escolha a forma como as pessoas buscam no Google.
- Mire em verde (70 ou mais) nas duas notas, mas o texto claro para o leitor vem antes da nota. Não repita a frase-chave de forma forçada.
- **Pode ignorar** o item "frase-chave no texto alternativo da capa": as capas são ilustrações abstratas, e o texto alternativo deve descrever a imagem.
- "Links para outros sites" pede uma fonte externa. Use quando o artigo citar dado, pesquisa ou ferramenta; não invente link só para a nota.
- Mudar o nome do arquivo (slug) muda o endereço. Faça só **antes** de publicar.

A análise não trava a publicação nem o build: é uma conferência obrigatória da rotina, não uma regra automática. Artigos criados pelo painel ainda não têm capa, então o item "Imagens" fica vermelho até alguém rodar `npm run capas`.

## Campos

| Campo | Significado e valores aceitos |
|---|---|
| `title` | Título com até 65 caracteres. |
| `excerpt` | Resumo de uma ou duas frases. |
| `meta_description` | Descrição entre 140 e 160 caracteres. |
| `date` | Data no formato `AAAA-MM-DD`. |
| `categoria` | `negocios`, `solucoes` ou `gestao`. |
| `subtema` | Vazio ou, conforme a categoria: Negócios (`marketing`, `vendas`), Soluções (`dados`, `desenvolvimento`, `inovacao`, `experiencia-do-cliente`), Gestão (`gestao-empresarial`, `big-techs`, `financas`). |
| `etapa_funil` | `awareness`, `consideracao` ou `intencao`. |
| `cta_tipo` | `diagnostico`, `material-rico` ou `newsletter`. |
| `cover` / `cover_alt` | Caminho `.webp` em `public/images/covers/` e seu texto alternativo. |
| `author` | Nome da pessoa autora. |
| `featured` | `true` em no máximo um artigo; normalmente `false`. |
| `draft` | `true` esconde o artigo; use `false` após a revisão. |
| `palavras_chave` | Lista obrigatória, separada por vírgulas. |

## O que não fazer

- Não usar `institucional` como categoria.
- Não colocar título `#` no corpo do artigo.
- Não publicar sem fonte para número.
- Não remover a revisão humana antes de trocar `draft` para `false`.

## Capa

As capas são geradas por código, no degradê azul → verde da marca, com um padrão visual por subtema
(onda para Marketing, leque para Vendas, pontos para Dados, faixas para Desenvolvimento, anéis para
Inovação, fita para Experiência do cliente, curvas para Gestão empresarial, pixels para Big techs e
degraus para Finanças). Cada artigo ganha uma variação única a partir do slug.

1. No front matter, use `cover: "/images/covers/<slug>.webp"`.
2. Rode `npm run capas`. Ele cria só as capas que faltam (precisa do Google Chrome instalado).
3. Preencha `cover_alt` com a descrição do padrão (a lista está em `scripts/capas/estilos.ts`, em `ALT_DO_PADRAO`).

Para refazer uma capa: `npm run capas -- --so <slug>`. Para usar uma capa feita à mão, salve o arquivo
com o mesmo nome em `public/images/covers/`; o script não substitui capas que já existem.
