// Substituto do módulo `url` do Node para o navegador, só com o que o pacote yoastseo usa
// (url.parse para ler protocolo e domínio dos links). Ligado em vite.config.ts.
// Sem ele, as verificações de links do Yoast quebram no painel.
const FORMATO = /^([a-z][a-z0-9+.-]*:)?(\/\/)?([^/?#]*)/i

export function parse(endereco: string, _parseQuery?: boolean, barrasIndicamHost?: boolean) {
  const [, protocolo, barras, resto] = endereco.trim().match(FORMATO) ?? []
  const temHost = Boolean(barras) && (Boolean(protocolo) || Boolean(barrasIndicamHost))
  const host = temHost ? resto.replace(/^[^@]*@/, '') : ''
  const hostname = host.replace(/:\d+$/, '').toLowerCase()
  return { protocol: protocolo ? protocolo.toLowerCase() : null, host: host || null, hostname: hostname || null }
}

export default { parse }
