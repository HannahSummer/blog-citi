import request from 'supertest'
import type { INestApplication } from '@nestjs/common'
import { criarApp, criarEditora, limparBanco, prisma } from './ajudas'
import { NewsletterService } from '../src/newsletter/newsletter.service'
import { TRANSPORTE_EMAIL, type MensagemEmail, type TransporteEmail } from '../src/newsletter/transporte'

afterAll(async () => { await prisma.$disconnect() })

describe('POST /api/newsletter', () => {
  let app: INestApplication
  beforeAll(async () => { app = await criarApp() })
  beforeEach(limparBanco)
  afterAll(async () => { await app.close() })

  const inscrever = (corpo: object) => request(app.getHttpServer()).post('/api/newsletter').send(corpo)

  it('inscreve o e-mail em minúsculas, com origem padrão "site"', async () => {
    const r = await inscrever({ email: '  Ana@Empresa.com.br ', consentimento_versao: 'diagnostico-v1-2026-10' })
    expect(r.status).toBe(201)
    const [inscrito] = await prisma.newsletterInscricao.findMany()
    expect(inscrito.email).toBe('ana@empresa.com.br')
    expect(inscrito.origem).toBe('site')
    expect(inscrito.ativo).toBe(true)
  })

  it('responde ok para e-mail já inscrito, sem duplicar', async () => {
    await inscrever({ email: 'ana@empresa.com.br', consentimento_versao: 'v1' })
    const r = await inscrever({ email: 'ANA@empresa.com.br', consentimento_versao: 'v1' })
    expect(r.status).toBe(201)
    expect(await prisma.newsletterInscricao.count()).toBe(1)
  })

  it('recusa e-mail inválido', async () => {
    const r = await inscrever({ email: 'nao-e-email', consentimento_versao: 'v1' })
    expect(r.status).toBe(400)
    expect(await prisma.newsletterInscricao.count()).toBe(0)
  })

  it('recusa sem versão do consentimento', async () => {
    const r = await inscrever({ email: 'ana@empresa.com.br' })
    expect(r.status).toBe(400)
  })

  it('o código do e-mail cancela a inscrição, e se inscrever de novo reativa', async () => {
    await inscrever({ email: 'ana@empresa.com.br', consentimento_versao: 'v1' })
    const { token_cancelamento } = await prisma.newsletterInscricao.findUniqueOrThrow({ where: { email: 'ana@empresa.com.br' } })
    expect((await request(app.getHttpServer()).post('/api/newsletter/cancelar').send({ token: token_cancelamento })).status).toBe(200)
    let inscrito = await prisma.newsletterInscricao.findUniqueOrThrow({ where: { email: 'ana@empresa.com.br' } })
    expect(inscrito.ativo).toBe(false)
    expect(inscrito.cancelado_em).not.toBeNull()

    await inscrever({ email: 'ana@empresa.com.br', consentimento_versao: 'v2' })
    inscrito = await prisma.newsletterInscricao.findUniqueOrThrow({ where: { email: 'ana@empresa.com.br' } })
    expect(inscrito.ativo).toBe(true)
    expect(inscrito.cancelado_em).toBeNull()
    expect(inscrito.consentimento_versao).toBe('v2')
  })

  it('cancelar com código desconhecido responde ok sem revelar nada; código malformado é recusado', async () => {
    expect((await request(app.getHttpServer()).post('/api/newsletter/cancelar').send({ token: '00000000-0000-4000-8000-000000000000' })).status).toBe(200)
    expect((await request(app.getHttpServer()).post('/api/newsletter/cancelar').send({ token: 'abc' })).status).toBe(400)
  })

  it('sem SMTP configurado, o painel avisa e não tenta enviar', async () => {
    await criarEditora()
    const token = (await request(app.getHttpServer()).post('/api/auth/entrar').send({ email: 'editora@citi.org.br', senha: 'senha-de-teste-123456' })).body.token
    const situacao = await request(app.getHttpServer()).get('/api/admin/newsletter/envio').set('Authorization', `Bearer ${token}`)
    expect(situacao.body.configurado).toBe(false)
    const r = await request(app.getHttpServer()).post('/api/admin/newsletter/teste').set('Authorization', `Bearer ${token}`).send({ edicao: {} })
    expect(r.status).toBe(503)
  })
})

describe('envio da newsletter pelo painel', () => {
  let app: INestApplication
  let token: string
  const enviados: MensagemEmail[] = []
  let falharPara = ''
  // No lugar do SMTP: guarda as mensagens e falha de propósito para um endereço.
  const transporteFalso: TransporteEmail = {
    configurado: true,
    remetente: 'CITi <newsletter@citi.org.br>',
    async enviar(mensagem) {
      if (mensagem.para === falharPara) throw new Error('caixa cheia')
      enviados.push(mensagem)
    },
  }
  const edicao = {
    assunto: 'Newsletter de teste',
    previa: 'Prévia',
    abertura: 'Olá!\n\nBoa leitura.',
    artigos: [{ titulo: 'Briefing de software', resumo: 'Resumo', link: '/blog/artigos/briefing-de-software', rotulo: 'Soluções' }],
    noticias: [],
    convite_diagnostico: true,
  }

  beforeAll(async () => { app = await criarApp((construtor) => construtor.overrideProvider(TRANSPORTE_EMAIL).useValue(transporteFalso)) })
  beforeEach(async () => {
    await limparBanco()
    enviados.length = 0
    falharPara = ''
    await criarEditora()
    token = (await request(app.getHttpServer()).post('/api/auth/entrar').send({ email: 'editora@citi.org.br', senha: 'senha-de-teste-123456' })).body.token
  })
  afterAll(async () => { await app.close() })

  const painel = (metodo: 'get' | 'post', caminho: string) => request(app.getHttpServer())[metodo](`/api/admin/newsletter${caminho}`).set('Authorization', `Bearer ${token}`)

  it('exige login', async () => {
    expect((await request(app.getHttpServer()).get('/api/admin/newsletter/envio')).status).toBe(401)
    expect((await request(app.getHttpServer()).post('/api/admin/newsletter/envio').send({ edicao })).status).toBe(401)
  })

  it('o teste vai só para a editora, com [Teste] no assunto, e não entra no histórico', async () => {
    const r = await painel('post', '/teste').send({ edicao })
    expect(r.status).toBe(200)
    expect(enviados).toHaveLength(1)
    expect(enviados[0].para).toBe('editora@citi.org.br')
    expect(enviados[0].assunto).toBe('[Teste] Newsletter de teste')
    expect(await prisma.newsletterEdicao.count()).toBe(0)
  })

  it('recusa edição sem artigos nem notícias', async () => {
    const r = await painel('post', '/teste').send({ edicao: { ...edicao, artigos: [], noticias: [] } })
    expect(r.status).toBe(400)
    expect(enviados).toHaveLength(0)
  })

  it('dispara para os inscritos ativos, cada um com o próprio link de cancelar, e registra as falhas', async () => {
    await prisma.newsletterInscricao.createMany({ data: [
      { email: 'a@empresa.com.br', consentimento_versao: 'v1' },
      { email: 'b@empresa.com.br', consentimento_versao: 'v1' },
      { email: 'cancelou@empresa.com.br', consentimento_versao: 'v1', ativo: false },
      { email: 'falha@empresa.com.br', consentimento_versao: 'v1' },
    ] })
    falharPara = 'falha@empresa.com.br'

    expect((await painel('get', '/envio')).body).toMatchObject({ configurado: true, inscritos: 3, enviando: false })
    // Total diferente do que o painel mostrou: não dispara.
    expect((await painel('post', '/envio').send({ edicao, confirmar_total: 2 })).status).toBe(409)

    const r = await painel('post', '/envio').send({ edicao, confirmar_total: 3 })
    expect(r.status).toBe(202)
    await app.get(NewsletterService).envioAtual

    expect(enviados.map((m) => m.para).sort()).toEqual(['a@empresa.com.br', 'b@empresa.com.br'])
    const tokenA = (await prisma.newsletterInscricao.findUniqueOrThrow({ where: { email: 'a@empresa.com.br' } })).token_cancelamento
    const paraA = enviados.find((m) => m.para === 'a@empresa.com.br')!
    expect(paraA.html).toContain(`/blog/newsletter/cancelar?t=${tokenA}`)
    expect(paraA.cabecalhos?.['List-Unsubscribe']).toContain(tokenA)
    expect(paraA.html).toContain('utm_source=newsletter')

    const situacao = (await painel('get', '/envio')).body
    expect(situacao.edicoes[0]).toMatchObject({ assunto: 'Newsletter de teste', status: 'concluida', total: 3, enviados: 2, falhas: 1, enviada_por: 'editora@citi.org.br' })
  })

  it('sem inscritos, não dispara', async () => {
    expect((await painel('post', '/envio').send({ edicao, confirmar_total: 0 })).status).toBe(400)
  })
})
