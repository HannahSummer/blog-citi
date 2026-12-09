import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseFrontMatter } from './frontMatter'
import { analisarArtigo, analisarNoticia, nivelGeral } from './yoast'

describe('análise Yoast', () => {
  it('dá SEO e legibilidade verdes a um artigo publicado e bem escrito', () => {
    const { metadata, content } = parseFrontMatter(readFileSync(join(process.cwd(), 'src/content/posts/whatsapp-para-vendas.md'), 'utf8'))
    const analise = analisarArtigo({ titulo: String(metadata.title), metaDescription: String(metadata.meta_description), palavrasChave: String(metadata.palavras_chave), corpo: content, slug: 'whatsapp-para-vendas' })
    expect(analise.fraseChave).toBe('WhatsApp para vendas')
    expect(analise.seo?.nivel).toBe('bom')
    expect(analise.legibilidade.nivel).toBe('bom')
    expect(analise.seo?.itens.every((item) => item.nome && !/^[a-z]+[A-Z]/.test(item.nome))).toBe(true)
  })

  it('sem palavras-chave não há nota de SEO, só de legibilidade', () => {
    const analise = analisarArtigo({ titulo: 'Título', metaDescription: '', palavrasChave: '', corpo: 'Um parágrafo curto.', slug: 'titulo' })
    expect(analise.seo).toBeNull()
    expect(analise.legibilidade.itens.length).toBeGreaterThan(0)
  })

  it('analisa a legibilidade de uma notícia e aponta frases longas', () => {
    const longa = 'A empresa anunciou hoje que vai ampliar a operação em todas as cidades onde já atua e também em outras cidades onde ainda não atua mas pretende atuar nos próximos anos com novas equipes.'
    const analise = analisarNoticia({ titulo: 'Empresa amplia operação', resumo: `${longa} ${longa}`, por_que_importa: `${longa} ${longa}` })
    expect(analise.seo).toBeNull()
    expect(analise.legibilidade.itens.find((item) => item.id === 'textSentenceLength')?.nivel).not.toBe('bom')
  })

  it('usa as faixas de cor do plugin', () => {
    expect([nivelGeral(90), nivelGeral(50), nivelGeral(10)]).toEqual(['bom', 'ok', 'ruim'])
  })
})
