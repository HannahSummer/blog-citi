import { describe, expect, it } from 'vitest'
import { comUtm, edicaoModelo, linkCancelamento, montarEmail, validarEdicao, type EdicaoNewsletter } from './newsletter-email'

const DATA = new Date('2026-12-14T12:00:00-03:00')
const edicao: EdicaoNewsletter = {
  ...edicaoModelo(DATA),
  artigos: [{ titulo: 'Briefing de software', resumo: 'O que definir antes de contratar.', link: '/blog/artigos/briefing-de-software', rotulo: 'Soluções' }],
  noticias: [{ titulo: 'Recife vai sediar instituto de IA', resumo: 'Resumo da notícia.', link: 'https://fonte.com.br/materia', rotulo: 'Consecti' }],
}

describe('montarEmail', () => {
  const { html, texto } = montarEmail(edicao, { linkCancelar: linkCancelamento('abc-123'), data: DATA })

  it('traz artigos, notícias, convite e o link pessoal de cancelamento', () => {
    expect(html).toContain('Briefing de software')
    expect(html).toContain('Recife vai sediar instituto de IA')
    expect(html).toContain('Fazer o diagnóstico')
    expect(html).toContain('https://blog.citi.org.br/blog/newsletter/cancelar?t=abc-123')
    expect(texto).toContain('Cancelar inscrição: https://blog.citi.org.br/blog/newsletter/cancelar?t=abc-123')
  })

  it('marca os links do blog com utm e mantém os links das fontes como estão', () => {
    expect(html).toContain('https://blog.citi.org.br/blog/artigos/briefing-de-software?utm_source=newsletter&amp;utm_medium=email&amp;utm_campaign=newsletter-2026-12-14')
    expect(html).toContain('href="https://fonte.com.br/materia"')
  })

  it('escapa o conteúdo vindo do painel', () => {
    const { html: perigoso } = montarEmail({ ...edicao, abertura: '<script>alert(1)</script>' }, { linkCancelar: '#' })
    expect(perigoso).not.toContain('<script>')
    expect(perigoso).toContain('&lt;script&gt;')
  })

  it('sem convite, o bloco do diagnóstico some', () => {
    expect(montarEmail({ ...edicao, convite_diagnostico: false }, { linkCancelar: '#' }).html).not.toContain('Fazer o diagnóstico')
  })
})

describe('validarEdicao', () => {
  it('aceita a edição completa', () => {
    expect(validarEdicao(edicao).edicao?.artigos).toHaveLength(1)
  })

  it('recusa edição sem assunto, sem conteúdo ou com link estranho', () => {
    expect(validarEdicao({ ...edicao, assunto: ' ' }).erro).toMatch(/assunto/)
    expect(validarEdicao({ ...edicao, artigos: [], noticias: [] }).erro).toMatch(/pelo menos um/)
    expect(validarEdicao({ ...edicao, artigos: [{ titulo: 'X', resumo: '', link: 'javascript:alert(1)' }] }).erro).toMatch(/link/)
  })
})

describe('comUtm', () => {
  it('não mexe em link inválido', () => {
    expect(comUtm('nao é link', 'c')).toBe('nao é link')
  })
})
