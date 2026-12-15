import { ApiTags, ApiBearerAuth, ApiBody, ApiOperation } from '@nestjs/swagger'
import { BadRequestException, Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { curto, ehObjeto, texto } from '../comum/texto'
import { EMAIL_REGEX, limites } from '../../../src/lib/diagnostico-schema'
import { EditoraGuard, type RequisicaoComEditora } from '../auth/editora.guard'
import { NewsletterService } from './newsletter.service'

@ApiTags('Newsletter')
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly newsletter: NewsletterService) {}

  // POST /api/newsletter: inscrição pelo site. E-mail já inscrito responde ok, sem revelar nada.
  @ApiOperation({ summary: 'Inscrever um e-mail na newsletter' })
  @ApiBody({ schema: { type: 'object', required: ['email', 'consentimento_versao'], properties: { email: { type: 'string' }, consentimento_versao: { type: 'string' }, origem: { type: 'string' } } } })
  @Post()
  @HttpCode(201)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async inscrever(@Body() corpo: unknown) {
    if (!ehObjeto(corpo)) throw new BadRequestException({ erro: 'Envio inválido.' })
    const email = texto(corpo.email).toLowerCase()
    const versao = texto(corpo.consentimento_versao)
    if (!email || email.length > limites.email.max || !EMAIL_REGEX.test(email)) throw new BadRequestException({ erro: 'Informe um e-mail válido.' })
    if (!versao || versao.length > 60) throw new BadRequestException({ erro: 'Versão do consentimento ausente.' })
    await this.newsletter.inscrever(email, versao, curto(corpo.origem) ?? 'site')
    return { ok: true }
  }

  // POST /api/newsletter/cancelar: chamado pela página /blog/newsletter/cancelar?t=<código>, aberta pelo link do e-mail.
  @ApiOperation({ summary: 'Cancelar a inscrição pelo código do link do e-mail' })
  @ApiBody({ schema: { type: 'object', required: ['token'], properties: { token: { type: 'string' } } } })
  @Post('cancelar')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  async cancelar(@Body() corpo: unknown) {
    await this.newsletter.cancelar(ehObjeto(corpo) ? corpo.token : undefined)
    return { ok: true }
  }
}

// Envio da newsletter pelo painel (/blog/admin/newsletter). Só editoras.
@ApiTags('Painel: newsletter')
@ApiBearerAuth()
@Controller('admin/newsletter')
@UseGuards(EditoraGuard)
export class NewsletterPainelController {
  constructor(private readonly newsletter: NewsletterService) {}

  // GET /api/admin/newsletter/envio: SMTP configurado?, número de inscritos e últimas edições.
  @ApiOperation({ summary: 'Situação do envio: configuração, inscritos e histórico' })
  @Get('envio')
  situacao() {
    return this.newsletter.situacao()
  }

  // POST /api/admin/newsletter/teste: { edicao, para? }. Sem "para", vai para o e-mail da editora logada.
  @ApiOperation({ summary: 'Enviar a edição como teste para um e-mail' })
  @Post('teste')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  enviarTeste(@Body() corpo: unknown, @Req() requisicao: RequisicaoComEditora) {
    return this.newsletter.enviarTeste(corpo, requisicao.editora.email)
  }

  // POST /api/admin/newsletter/envio: { edicao, confirmar_total }. Dispara para todos os inscritos ativos.
  @ApiOperation({ summary: 'Disparar a edição para todos os inscritos ativos' })
  @Post('envio')
  @HttpCode(202)
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  enviar(@Body() corpo: unknown, @Req() requisicao: RequisicaoComEditora) {
    return this.newsletter.iniciarEnvio(corpo, requisicao.editora.email)
  }
}
