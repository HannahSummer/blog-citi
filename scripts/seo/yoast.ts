import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseFrontMatter } from '../../src/lib/frontMatter'
// A análise (pacote oficial yoastseo, o mesmo do plugin para WordPress) é a mesma do painel.
import { analisarArtigo, type NivelYoast } from '../../src/lib/yoast'

// Uso: npm run seo                  → resumo de todos os artigos publicados
//      npm run seo -- <slug>        → detalhes de um artigo (o que melhorar)
// A frase-chave é a primeira de `palavras_chave`. O Yoast é uma orientação, não uma regra:
// não quebra o build, e um texto claro para o leitor vale mais que uma nota verde.

const postsDirectory = join(process.cwd(), 'src', 'content', 'posts')
const cor: Record<NivelYoast, string> = { bom: '🟢', ok: '🟠', ruim: '🔴' }

function analisar(arquivo: string) {
  const { metadata, content } = parseFrontMatter(readFileSync(join(postsDirectory, arquivo), 'utf8'))
  const slug = arquivo.replace(/\.md$/, '')
  const analise = analisarArtigo({
    titulo: String(metadata.title ?? ''),
    metaDescription: String(metadata.meta_description ?? ''),
    palavrasChave: String(metadata.palavras_chave ?? ''),
    corpo: content,
    slug,
    capa: metadata.cover ? String(metadata.cover) : undefined,
    capaAlt: String(metadata.cover_alt ?? ''),
  })
  return { slug, rascunho: metadata.draft === true || metadata.draft === 'true', ...analise }
}

const filtro = process.argv[2]
const arquivos = readdirSync(postsDirectory).filter((arquivo) => arquivo.endsWith('.md') && (!filtro || arquivo === `${filtro}.md`))
if (!arquivos.length) { console.error(`Nenhum artigo encontrado${filtro ? ` com o slug "${filtro}"` : ''}.`); process.exit(1) }

for (const analise of arquivos.map(analisar).filter((analise) => filtro || !analise.rascunho)) {
  const { seo, legibilidade } = analise
  const notaSeo = seo ? `${cor[seo.nivel]} SEO ${String(seo.nota).padStart(3)}` : '🔴 SEO sem frase-chave'
  console.log(`\n${notaSeo}  ${cor[legibilidade.nivel]} Legibilidade ${String(legibilidade.nota).padStart(3)}  ${analise.slug}  (frase-chave: "${analise.fraseChave}")`)
  // Sem slug, mostra só o que precisa de atenção; com slug, mostra tudo.
  for (const item of [...(seo?.itens ?? []), ...legibilidade.itens]) {
    if (!filtro && item.nivel === 'bom') continue
    const detalhe = item.nivel === 'bom' ? 'ok' : `${item.dica} (${item.original})`
    console.log(`   ${cor[item.nivel]} ${item.nome}${filtro ? `: ${detalhe}` : ''}`)
  }
}
console.log('\nNotas de 0 a 100, como no plugin Yoast. Para ver os detalhes de um artigo: npm run seo -- <slug>')
