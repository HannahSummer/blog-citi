import { BadRequestException, ConflictException, Inject, Injectable, Logger, type OnModuleInit, ServiceUnavailableException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { ehObjeto, texto } from '../comum/texto'
import { EMAIL_REGEX, limites } from '../../../src/lib/diagnostico-schema'
import { linkCancelamento, montarEmail, validarEdicao, type EdicaoNewsletter } from '../../../src/lib/newsletter-email'
import { configuracaoEmail, TRANSPORTE_EMAIL, type TransporteEmail } from './transporte'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const esperar = (ms: number) => new Promise((resolver) => setTimeout(resolver, ms))

function lerEdicao(corpo: unknown): EdicaoNewsletter {
  const { edicao, erro } = validarEdicao(ehObjeto(corpo) ? corpo.edicao : undefined)
  if (!edicao) throw new BadRequestException({ erro })
  return edicao
}

@Injectable()
export class NewsletterService implements OnModuleInit {
  private readonly logger = new Logger('Newsletter')
  // Envio em andamento (um por vez). Os testes aguardam esta promessa.
  envioAtual: Promise<void> | null = null

  constructor(private readonly prisma: PrismaService, @Inject(TRANSPORTE_EMAIL) private readonly transporte: TransporteEmail) {}

  // Se a API reiniciou no meio de um envio, a edição fica marcada como interrompida (o painel mostra quantos receberam).
  async onModuleInit() {
    await this.prisma.newsletterEdicao.updateMany({ where: { status: 'enviando' }, data: { status: 'interrompida', concluida_em: new Date() } })
  }

  // Inscrição pelo site ou pelo diagnóstico. Quem tinha cancelado e se inscreve de novo volta a receber.
  async inscrever(email: string, versao: string, origem: string) {
    await this.prisma.newsletterInscricao.upsert({
      where: { email },
      create: { email, origem, consentimento_versao: versao },
      update: { ativo: true, cancelado_em: null, consentimento_versao: versao },
    })
  }

  // Link "Cancelar inscrição" do e-mail. Responde ok mesmo para código desconhecido (não revela quem está na lista).
  async cancelar(token: unknown) {
    const codigo = texto(token)
    if (!UUID.test(codigo)) throw new BadRequestException({ erro: 'Link de cancelamento inválido.' })
    await this.prisma.newsletterInscricao.updateMany({ where: { token_cancelamento: codigo, ativo: true }, data: { ativo: false, cancelado_em: new Date() } })
  }

  async situacao() {
    const [inscritos, edicoes] = await Promise.all([
      this.prisma.newsletterInscricao.count({ where: { ativo: true } }),
      this.prisma.newsletterEdicao.findMany({ orderBy: { criado_em: 'desc' }, take: 10, select: { id: true, criado_em: true, assunto: true, status: true, total: true, enviados: true, falhas: true, enviada_por: true, concluida_em: true } }),
    ])
    return { configurado: this.transporte.configurado, remetente: this.transporte.remetente, inscritos, enviando: edicoes.some((edicao) => edicao.status === 'enviando'), edicoes }
  }

  private exigirSmtp() {
    if (!this.transporte.configurado) throw new ServiceUnavailableException({ erro: 'O envio de e-mails não está configurado na API (SMTP_HOST e NEWSLETTER_REMETENTE). Veja docs/15-NEWSLETTER.md.' })
  }

  // E-mail de teste para uma pessoa da equipe. Não entra no histórico e o link de cancelar é de exemplo.
  async enviarTeste(corpo: unknown, emailDaEditora: string) {
    this.exigirSmtp()
    const edicao = lerEdicao(corpo)
    const para = (texto(ehObjeto(corpo) ? corpo.para : '') || emailDaEditora).toLowerCase()
    if (para.length > limites.email.max || !EMAIL_REGEX.test(para)) throw new BadRequestException({ erro: 'Informe um e-mail válido para o teste.' })
    const { siteUrl } = configuracaoEmail()
    const { html, texto: versaoTexto } = montarEmail(edicao, { linkCancelar: linkCancelamento('teste', siteUrl), siteUrl })
    await this.transporte.enviar({ para, assunto: `[Teste] ${edicao.assunto}`, html, texto: versaoTexto })
    return { para }
  }

  // Dispara a edição para todos os inscritos ativos. Responde na hora; o envio segue em segundo plano e o painel acompanha.
  // `confirmar_total` precisa bater com o número de inscritos que o painel mostrou, para ninguém disparar sem saber para quantos.
  async iniciarEnvio(corpo: unknown, emailDaEditora: string) {
    this.exigirSmtp()
    const edicao = lerEdicao(corpo)
    if (this.envioAtual || (await this.prisma.newsletterEdicao.count({ where: { status: 'enviando' } }))) throw new ConflictException({ erro: 'Já há uma edição sendo enviada. Aguarde terminar.' })
    const inscritos = await this.prisma.newsletterInscricao.findMany({ where: { ativo: true }, select: { email: true, token_cancelamento: true }, orderBy: { created_at: 'asc' } })
    if (!inscritos.length) throw new BadRequestException({ erro: 'Ainda não há inscritos ativos na newsletter.' })
    if (!ehObjeto(corpo) || corpo.confirmar_total !== inscritos.length) throw new ConflictException({ erro: `A lista mudou: agora são ${inscritos.length} inscritos. Confira e confirme de novo.` })

    const registro = await this.prisma.newsletterEdicao.create({ data: { assunto: edicao.assunto, conteudo: edicao as object, total: inscritos.length, enviada_por: emailDaEditora } })
    this.envioAtual = this.processar(registro.id, edicao, inscritos).finally(() => { this.envioAtual = null })
    return { id: registro.id, total: inscritos.length }
  }

  private async processar(id: string, edicao: EdicaoNewsletter, inscritos: Array<{ email: string; token_cancelamento: string }>) {
    const { siteUrl, intervaloMs } = configuracaoEmail()
    const data = new Date()
    try {
      for (const [indice, inscrito] of inscritos.entries()) {
        const cancelar = linkCancelamento(inscrito.token_cancelamento, siteUrl)
        const { html, texto: versaoTexto } = montarEmail(edicao, { linkCancelar: cancelar, siteUrl, data })
        let campo: 'enviados' | 'falhas' = 'enviados'
        try {
          // List-Unsubscribe: Gmail e Outlook mostram o botão "Cancelar inscrição" ao lado do remetente.
          await this.transporte.enviar({ para: inscrito.email, assunto: edicao.assunto, html, texto: versaoTexto, cabecalhos: { 'List-Unsubscribe': `<${cancelar}>` } })
        } catch (erro) {
          campo = 'falhas'
          this.logger.warn(`Falha ao enviar para o inscrito ${indice + 1} de ${inscritos.length}: ${(erro as Error).message}`)
        }
        await this.prisma.newsletterEdicao.update({ where: { id }, data: { [campo]: { increment: 1 } } })
        if (intervaloMs > 0 && indice < inscritos.length - 1) await esperar(intervaloMs)
      }
      await this.prisma.newsletterEdicao.update({ where: { id }, data: { status: 'concluida', concluida_em: new Date() } })
    } catch (erro) {
      this.logger.error(`Envio interrompido: ${(erro as Error).message}`)
      await this.prisma.newsletterEdicao.update({ where: { id }, data: { status: 'interrompida', concluida_em: new Date() } }).catch(() => undefined)
    }
  }
}
