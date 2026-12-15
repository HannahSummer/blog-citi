// Modelo do e-mail da newsletter. Usado pelo painel (prévia) e pela API (envio), por isso não depende do navegador.
// O HTML segue as regras de e-mail: tabelas, estilos inline, largura de 600px e nenhuma imagem obrigatória para ler.
// Todo texto passa por escapar(): o conteúdo vem do painel e nunca é tratado como HTML.

export interface ItemNewsletter {
  titulo: string
  resumo: string
  link: string
  /** Categoria do artigo ou nome da fonte da notícia. */
  rotulo?: string
}

export interface EdicaoNewsletter {
  assunto: string
  /** Texto que aparece ao lado do assunto na caixa de entrada. */
  previa: string
  /** Abertura da edição. Parágrafos separados por linha em branco. */
  abertura: string
  artigos: ItemNewsletter[]
  noticias: ItemNewsletter[]
  /** Mostra o convite para o diagnóstico gratuito no fim do e-mail. */
  convite_diagnostico: boolean
}

export const LIMITES_NEWSLETTER = { assunto: 120, previa: 150, abertura: 1500, titulo: 200, resumo: 600, link: 500, rotulo: 80, itens: 6 }

const SITE_PADRAO = 'https://blog.citi.org.br'

// Endereço da página que cancela a inscrição. O código vai em ?t= e a página pede confirmação (robôs que abrem links não cancelam ninguém).
export const linkCancelamento = (token: string, siteUrl = SITE_PADRAO) => `${siteUrl}/blog/newsletter/cancelar?t=${encodeURIComponent(token)}`

// Campanha usada nos links do blog (utm_campaign), com a data do envio: aparece em Métricas → Campanhas.
export function campanhaDaEdicao(data = new Date()) {
  const dia = data.toLocaleDateString('en-CA', { timeZone: 'America/Recife' })
  return `newsletter-${dia}`
}

// Links para o próprio blog ganham utm_*; links de fontes externas ficam como estão.
export function comUtm(link: string, campanha: string, siteUrl = SITE_PADRAO) {
  const absoluto = link.startsWith('/') ? `${siteUrl}${link}` : link
  try {
    const url = new URL(absoluto)
    const doBlog = [new URL(siteUrl).host, new URL(SITE_PADRAO).host].includes(url.host)
    if (!doBlog) return absoluto
    url.searchParams.set('utm_source', 'newsletter')
    url.searchParams.set('utm_medium', 'email')
    url.searchParams.set('utm_campaign', campanha)
    return url.toString()
  } catch {
    return absoluto
  }
}

export const escapar = (valor: string) => valor.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const paragrafos = (texto: string) => texto.split(/\n\s*\n/).map((parte) => parte.trim()).filter(Boolean)

// Confere o que chega do painel. Devolve a edição limpa ou a primeira mensagem de erro.
export function validarEdicao(dados: unknown): { edicao: EdicaoNewsletter; erro?: undefined } | { edicao?: undefined; erro: string } {
  if (!dados || typeof dados !== 'object') return { erro: 'Edição inválida.' }
  const bruto = dados as Record<string, unknown>
  const texto = (valor: unknown) => (typeof valor === 'string' ? valor.trim() : '')
  const assunto = texto(bruto.assunto)
  const previa = texto(bruto.previa)
  const abertura = texto(bruto.abertura).replace(/\r\n/g, '\n')
  if (!assunto) return { erro: 'Escreva o assunto do e-mail.' }
  if (assunto.length > LIMITES_NEWSLETTER.assunto) return { erro: `O assunto pode ter até ${LIMITES_NEWSLETTER.assunto} caracteres.` }
  if (previa.length > LIMITES_NEWSLETTER.previa) return { erro: `A prévia pode ter até ${LIMITES_NEWSLETTER.previa} caracteres.` }
  if (!abertura) return { erro: 'Escreva a abertura da edição.' }
  if (abertura.length > LIMITES_NEWSLETTER.abertura) return { erro: `A abertura pode ter até ${LIMITES_NEWSLETTER.abertura} caracteres.` }

  const lerItens = (valor: unknown, nome: string): ItemNewsletter[] | string => {
    if (valor === undefined) return []
    if (!Array.isArray(valor)) return `Lista de ${nome} inválida.`
    if (valor.length > LIMITES_NEWSLETTER.itens) return `Use no máximo ${LIMITES_NEWSLETTER.itens} ${nome}.`
    const itens: ItemNewsletter[] = []
    for (const item of valor) {
      if (!item || typeof item !== 'object') return `Item de ${nome} inválido.`
      const campos = item as Record<string, unknown>
      const titulo = texto(campos.titulo)
      const resumo = texto(campos.resumo)
      const link = texto(campos.link)
      const rotulo = texto(campos.rotulo)
      if (!titulo || titulo.length > LIMITES_NEWSLETTER.titulo) return `Confira o título dos ${nome}.`
      if (resumo.length > LIMITES_NEWSLETTER.resumo) return `O resumo de "${titulo}" está longo demais.`
      if (!/^(https?:\/\/|\/)/.test(link) || link.length > LIMITES_NEWSLETTER.link) return `O link de "${titulo}" precisa começar com https:// ou /.`
      if (rotulo.length > LIMITES_NEWSLETTER.rotulo) return `O rótulo de "${titulo}" está longo demais.`
      itens.push({ titulo, resumo, link, ...(rotulo ? { rotulo } : {}) })
    }
    return itens
  }
  const artigos = lerItens(bruto.artigos, 'artigos')
  if (typeof artigos === 'string') return { erro: artigos }
  const noticias = lerItens(bruto.noticias, 'notícias')
  if (typeof noticias === 'string') return { erro: noticias }
  if (!artigos.length && !noticias.length) return { erro: 'Escolha pelo menos um artigo ou uma notícia.' }
  return { edicao: { assunto, previa, abertura, artigos, noticias, convite_diagnostico: bruto.convite_diagnostico !== false } }
}

// Cores da marca, em hexadecimal (programas de e-mail não entendem variáveis CSS).
const COR = { fundo: '#eef2ef', papel: '#ffffff', escuro: '#131b17', verde: '#00db59', verdeTexto: '#00873a', texto: '#1f2a24', suave: '#5b6660', linha: '#dfe6e1' }
const FONTE = "font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;"

export interface OpcoesEmail {
  /** Link pessoal de cancelamento. Na prévia do painel, use um link de exemplo. */
  linkCancelar: string
  siteUrl?: string
  data?: Date
}

export function montarEmail(edicao: EdicaoNewsletter, opcoes: OpcoesEmail): { html: string; texto: string } {
  const siteUrl = opcoes.siteUrl ?? SITE_PADRAO
  const campanha = campanhaDaEdicao(opcoes.data)
  const link = (valor: string) => escapar(comUtm(valor, campanha, siteUrl))
  const cancelar = escapar(opcoes.linkCancelar)

  const titulo = (texto: string) => `<tr><td style="padding: 32px 40px 8px; ${FONTE} font-size: 12px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: ${COR.verdeTexto};">${escapar(texto)}</td></tr>`
  const item = (dado: ItemNewsletter, chamada: string) => `<tr><td style="padding: 12px 40px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;"><tr><td style="padding: 0 0 16px; border-bottom: 1px solid ${COR.linha};">
      ${dado.rotulo ? `<p style="margin: 0 0 6px; ${FONTE} font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: ${COR.suave};">${escapar(dado.rotulo)}</p>` : ''}
      <a href="${link(dado.link)}" style="${FONTE} font-size: 19px; line-height: 25px; font-weight: 700; color: ${COR.texto}; text-decoration: none;">${escapar(dado.titulo)}</a>
      ${dado.resumo ? `<p style="margin: 8px 0 10px; ${FONTE} font-size: 15px; line-height: 23px; color: ${COR.suave};">${escapar(dado.resumo)}</p>` : ''}
      <a href="${link(dado.link)}" style="${FONTE} font-size: 14px; font-weight: 700; color: ${COR.verdeTexto}; text-decoration: none;">${escapar(chamada)} &rarr;</a>
    </td></tr></table>
  </td></tr>`

  const abertura = paragrafos(edicao.abertura).map((parte) => `<p style="margin: 0 0 14px; ${FONTE} font-size: 16px; line-height: 25px; color: ${COR.texto};">${escapar(parte).replace(/\n/g, '<br>')}</p>`).join('')
  const convite = edicao.convite_diagnostico ? `<tr><td style="padding: 28px 40px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; background: ${COR.escuro}; border-radius: 14px;"><tr><td style="padding: 26px 28px;">
      <p style="margin: 0 0 8px; ${FONTE} font-size: 20px; line-height: 26px; font-weight: 700; color: #ffffff;">Quer saber por onde começar na sua empresa?</p>
      <p style="margin: 0 0 18px; ${FONTE} font-size: 15px; line-height: 23px; color: #c9d3cd;">O diagnóstico gratuito do CITi leva poucos minutos e mostra quais processos têm mais a ganhar com tecnologia.</p>
      <a href="${link('/blog/diagnostico')}" style="display: inline-block; padding: 12px 20px; border-radius: 999px; background: ${COR.verde}; ${FONTE} font-size: 14px; font-weight: 700; color: ${COR.escuro}; text-decoration: none;">Fazer o diagnóstico</a>
    </td></tr></table>
  </td></tr>` : ''

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapar(edicao.assunto)}</title>
</head>
<body style="margin: 0; padding: 0; background: ${COR.fundo};">
<div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">${escapar(edicao.previa)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; background: ${COR.fundo};"><tr><td align="center" style="padding: 24px 12px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="border-collapse: collapse; width: 100%; max-width: 600px; background: ${COR.papel}; border-radius: 16px; overflow: hidden;">
    <tr><td style="padding: 26px 40px; background: ${COR.escuro};">
      <a href="${link('/blog')}" style="text-decoration: none;"><img src="${escapar(siteUrl)}/assets/logo-citi.png" width="72" alt="CITi" style="display: block; border: 0; width: 72px; height: auto; ${FONTE} font-size: 20px; font-weight: 700; color: #ffffff;"></a>
      <p style="margin: 18px 0 0; ${FONTE} font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase; color: ${COR.verde};">Newsletter do Blog CITi</p>
    </td></tr>
    <tr><td style="padding: 32px 40px 4px;">${abertura}</td></tr>
    ${edicao.artigos.length ? titulo('Artigos da semana') + edicao.artigos.map((dado) => item(dado, 'Ler o artigo')).join('') : ''}
    ${edicao.noticias.length ? titulo('Notícias que importam') + edicao.noticias.map((dado) => item(dado, 'Ler na fonte')).join('') : ''}
    ${convite}
    <tr><td style="padding: 32px 40px 36px; ${FONTE} font-size: 12px; line-height: 19px; color: ${COR.suave};">
      <p style="margin: 0 0 8px;">Você recebe este e-mail porque se inscreveu na newsletter do Blog CITi. As notícias são resumos feitos pela nossa equipe, com o link da fonte original.</p>
      <p style="margin: 0 0 8px;">CITi, empresa júnior de tecnologia do Centro de Informática da UFPE. Recife, PE.</p>
      <p style="margin: 0;"><a href="${link('/blog')}" style="color: ${COR.suave};">Blog</a> &middot; <a href="https://www.linkedin.com/company/citiufpe/" style="color: ${COR.suave};">LinkedIn</a> &middot; <a href="https://www.instagram.com/citiufpe/" style="color: ${COR.suave};">Instagram</a> &middot; <a href="${cancelar}" style="color: ${COR.suave};">Cancelar inscrição</a></p>
    </td></tr>
  </table>
</td></tr></table>
</body>
</html>`

  const linhaItem = (dado: ItemNewsletter) => [dado.rotulo ? `[${dado.rotulo}] ${dado.titulo}` : dado.titulo, dado.resumo, comUtm(dado.link, campanha, siteUrl)].filter(Boolean).join('\n')
  const texto = [
    'NEWSLETTER DO BLOG CITi',
    paragrafos(edicao.abertura).join('\n\n'),
    edicao.artigos.length ? `ARTIGOS DA SEMANA\n\n${edicao.artigos.map(linhaItem).join('\n\n')}` : '',
    edicao.noticias.length ? `NOTÍCIAS QUE IMPORTAM\n\n${edicao.noticias.map(linhaItem).join('\n\n')}` : '',
    edicao.convite_diagnostico ? `Quer saber por onde começar na sua empresa? Faça o diagnóstico gratuito do CITi:\n${comUtm('/blog/diagnostico', campanha, siteUrl)}` : '',
    `---\nVocê recebe este e-mail porque se inscreveu na newsletter do Blog CITi.\nCancelar inscrição: ${opcoes.linkCancelar}`,
  ].filter(Boolean).join('\n\n')

  return { html, texto }
}

// Modelo base: ponto de partida do painel. Troque a abertura e escolha os artigos e notícias da semana.
export const ABERTURA_MODELO = `Olá!

Nesta edição, separamos os artigos da semana no blog e as notícias que mais podem afetar quem toma decisões de tecnologia numa empresa.

Boa leitura, e se algum tema tiver a ver com um desafio da sua empresa, é só responder este e-mail.`

export const edicaoModelo = (data = new Date()): EdicaoNewsletter => ({
  assunto: `Newsletter do Blog CITi · ${data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', timeZone: 'America/Recife' })}`,
  previa: 'Os artigos da semana e as notícias de tecnologia que importam para a sua empresa.',
  abertura: ABERTURA_MODELO,
  artigos: [],
  noticias: [],
  convite_diagnostico: true,
})
