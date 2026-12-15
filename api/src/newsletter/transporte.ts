import { createTransport } from 'nodemailer'

// Envio de e-mail por SMTP: funciona com qualquer provedor (Brevo, Resend, Amazon SES, Google Workspace...).
// Sem SMTP_HOST e NEWSLETTER_REMETENTE, a API sobe normalmente e o painel avisa que falta configurar.
// No ambiente local (docker compose), o SMTP é o Mailpit: os e-mails aparecem em http://localhost:8025 e não saem para a internet.

export const TRANSPORTE_EMAIL = Symbol('TRANSPORTE_EMAIL')

export interface MensagemEmail { para: string; assunto: string; html: string; texto: string; cabecalhos?: Record<string, string> }

export interface TransporteEmail {
  configurado: boolean
  remetente: string | null
  enviar(mensagem: MensagemEmail): Promise<void>
}

export function configuracaoEmail() {
  const host = process.env.SMTP_HOST?.trim() ?? ''
  const remetente = process.env.NEWSLETTER_REMETENTE?.trim() ?? ''
  const porta = Number(process.env.SMTP_PORTA ?? 587)
  return {
    host,
    porta,
    // Porta 465 usa TLS desde o início; 587 e 25 sobem para TLS com STARTTLS quando o servidor oferece.
    seguro: process.env.SMTP_SEGURO ? process.env.SMTP_SEGURO === 'true' : porta === 465,
    usuario: process.env.SMTP_USUARIO?.trim() ?? '',
    senha: process.env.SMTP_SENHA ?? '',
    remetente,
    responderPara: process.env.NEWSLETTER_RESPONDER_PARA?.trim() || undefined,
    // Endereço do blog usado nos links do e-mail (artigos e cancelamento).
    siteUrl: (process.env.NEWSLETTER_SITE_URL?.trim() || 'https://blog.citi.org.br').replace(/\/$/, ''),
    // Pausa entre um e-mail e outro, para respeitar o limite por segundo do provedor.
    intervaloMs: Number(process.env.NEWSLETTER_INTERVALO_MS ?? 300),
    configurado: Boolean(host && remetente),
  }
}

export function criarTransporteSmtp(): TransporteEmail {
  const cfg = configuracaoEmail()
  if (!cfg.configurado) return { configurado: false, remetente: null, enviar: async () => { throw new Error('SMTP não configurado.') } }
  const smtp = createTransport({
    host: cfg.host,
    port: cfg.porta,
    secure: cfg.seguro,
    auth: cfg.usuario ? { user: cfg.usuario, pass: cfg.senha } : undefined,
    pool: true,
    maxConnections: 2,
  })
  return {
    configurado: true,
    remetente: cfg.remetente,
    async enviar({ para, assunto, html, texto, cabecalhos }) {
      await smtp.sendMail({ from: cfg.remetente, replyTo: cfg.responderPara, to: para, subject: assunto, html, text: texto, headers: cabecalhos })
    },
  }
}
