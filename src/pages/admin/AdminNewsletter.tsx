import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, Mail, RotateCcw, Send } from 'lucide-react'
import { PainelInterno } from '../../components/painel/PainelInterno'
import { posts } from '../../data/posts'
import type { NewsItem } from '../../data/noticias'
import { formatarData } from '../../lib/datas'
import { LIMITES_NEWSLETTER, edicaoModelo, linkCancelamento, montarEmail, validarEdicao, type EdicaoNewsletter, type ItemNewsletter } from '../../lib/newsletter-email'
import { buscarNoticiasPublicadas } from '../../services/noticias'
import { dispararNewsletter, enviarTesteNewsletter, situacaoNewsletter, type SituacaoNewsletter } from '../../services/newsletter'

export function AdminNewsletter() {
  return <PainelInterno titulo="Montar a" destaque="newsletter."><Newsletter /></PainelInterno>
}

const RASCUNHO = 'citi-newsletter-rascunho'
const SEMANA = 8 * 86_400_000
const STATUS: Record<string, string> = { enviando: 'Enviando…', concluida: 'Enviada', interrompida: 'Interrompida' }

const doArtigo = (post: (typeof posts)[number]): ItemNewsletter => ({ titulo: post.title, resumo: post.excerpt, link: `/blog/artigos/${post.slug}`, rotulo: post.category })
const daNoticia = (noticia: NewsItem): ItemNewsletter => ({ titulo: noticia.title, resumo: noticia.summary, link: noticia.link, rotulo: noticia.source })
const recentes = <T,>(itens: T[], data: (item: T) => string) => {
  const daSemana = itens.filter((item) => Date.now() - new Date(`${data(item)}T12:00:00`).getTime() <= SEMANA)
  return (daSemana.length ? daSemana : itens).slice(0, 3)
}

// Rascunho guardado no navegador, para não perder o texto ao trocar de seção do painel.
function lerRascunho(): EdicaoNewsletter | null {
  try { return validarEdicao(JSON.parse(localStorage.getItem(RASCUNHO) ?? 'null')).edicao ?? null } catch { return null }
}

function Newsletter() {
  const [noticias, setNoticias] = useState<NewsItem[]>([])
  const [edicao, setEdicao] = useState<EdicaoNewsletter>(() => lerRascunho() ?? { ...edicaoModelo(), artigos: recentes(posts, (post) => post.date).map(doArtigo) })
  const [situacao, setSituacao] = useState<SituacaoNewsletter | null>(null)
  const [para, setPara] = useState('')
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const atualizarSituacao = useCallback(() => situacaoNewsletter().then(setSituacao).catch((e: Error) => setAviso({ tipo: 'erro', texto: e.message })), [])

  useEffect(() => {
    atualizarSituacao()
    buscarNoticiasPublicadas().then((lista) => {
      const ordenadas = [...lista].sort((a, b) => b.date.localeCompare(a.date))
      setNoticias(ordenadas)
      // Primeira vez (sem rascunho): já sugere as notícias da semana.
      if (!lerRascunho()) setEdicao((atual) => ({ ...atual, noticias: recentes(ordenadas, (noticia) => noticia.date).map(daNoticia) }))
    })
  }, [atualizarSituacao])

  // Enquanto uma edição está saindo, o painel acompanha o progresso.
  useEffect(() => {
    if (!situacao?.enviando) return
    const intervalo = setInterval(atualizarSituacao, 3000)
    return () => clearInterval(intervalo)
  }, [situacao?.enviando, atualizarSituacao])

  useEffect(() => { try { localStorage.setItem(RASCUNHO, JSON.stringify(edicao)) } catch { /* sem espaço: segue sem rascunho */ } }, [edicao])

  const previa = useMemo(() => montarEmail(edicao, { linkCancelar: linkCancelamento('exemplo'), siteUrl: window.location.origin }).html, [edicao])
  const erro = validarEdicao(edicao).erro
  const muda = <K extends keyof EdicaoNewsletter>(campo: K, valor: EdicaoNewsletter[K]) => setEdicao((atual) => ({ ...atual, [campo]: valor }))
  const alternar = (campo: 'artigos' | 'noticias', item: ItemNewsletter) => setEdicao((atual) => {
    const lista = atual[campo]
    const tem = lista.some((atualItem) => atualItem.link === item.link)
    if (!tem && lista.length >= LIMITES_NEWSLETTER.itens) return atual
    return { ...atual, [campo]: tem ? lista.filter((atualItem) => atualItem.link !== item.link) : [...lista, item] }
  })

  async function executar(acao: () => Promise<string>) {
    setOcupado(true)
    setAviso(null)
    try { setAviso({ tipo: 'ok', texto: await acao() }) } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }) } finally { setOcupado(false) }
  }

  const enviarTeste = () => executar(async () => `Teste enviado para ${(await enviarTesteNewsletter(edicao, para.trim())).para}. Confira a caixa de entrada (e o spam).`)
  const disparar = () => {
    if (!situacao) return
    const total = situacao.inscritos
    if (!window.confirm(`Enviar "${edicao.assunto}" para ${total} ${total === 1 ? 'inscrito' : 'inscritos'}?\n\nNão dá para desfazer. Mandou o teste e conferiu antes?`)) return
    executar(async () => {
      await dispararNewsletter(edicao, total)
      await atualizarSituacao()
      return `Envio iniciado para ${total} ${total === 1 ? 'inscrito' : 'inscritos'}. O andamento aparece no histórico abaixo.`
    })
  }
  const recomecar = () => { if (window.confirm('Voltar ao modelo base? O texto atual será descartado.')) setEdicao({ ...edicaoModelo(), artigos: recentes(posts, (post) => post.date).map(doArtigo), noticias: recentes(noticias, (noticia) => noticia.date).map(daNoticia) }) }

  return <div className="admin-fila newsletter-painel">
    {situacao && !situacao.configurado && <p className="admin-aviso"><AlertTriangle size={16} /> O envio ainda não está configurado na API (SMTP_HOST e NEWSLETTER_REMETENTE). Dá para montar e ver a prévia; o teste e o disparo ficam liberados depois. Veja docs/15-NEWSLETTER.md.</p>}

    <div className="newsletter-editor">
      <section className="admin-card newsletter-campos" aria-label="Conteúdo da edição">
        <label className="admin-field">Assunto
          <input value={edicao.assunto} maxLength={LIMITES_NEWSLETTER.assunto} onChange={(evento) => muda('assunto', evento.target.value)} />
          <small className="admin-contador">{edicao.assunto.length} / {LIMITES_NEWSLETTER.assunto}</small>
        </label>
        <label className="admin-field">Prévia (aparece ao lado do assunto na caixa de entrada)
          <input value={edicao.previa} maxLength={LIMITES_NEWSLETTER.previa} onChange={(evento) => muda('previa', evento.target.value)} />
        </label>
        <label className="admin-field">Abertura (deixe uma linha em branco entre os parágrafos)
          <textarea rows={6} value={edicao.abertura} maxLength={LIMITES_NEWSLETTER.abertura} onChange={(evento) => muda('abertura', evento.target.value)} />
        </label>

        <fieldset className="newsletter-escolha">
          <legend>Artigos <b>{edicao.artigos.length} de até {LIMITES_NEWSLETTER.itens}</b></legend>
          <div>{posts.map((post) => {
            const item = doArtigo(post)
            return <label key={post.slug}><input type="checkbox" checked={edicao.artigos.some((escolhido) => escolhido.link === item.link)} onChange={() => alternar('artigos', item)} /><span>{post.title}<small>{formatarData(post.date)} · {post.category}</small></span></label>
          })}</div>
        </fieldset>

        <fieldset className="newsletter-escolha">
          <legend>Notícias publicadas <b>{edicao.noticias.length} de até {LIMITES_NEWSLETTER.itens}</b></legend>
          {noticias.length === 0 ? <p className="admin-muted">Nenhuma notícia publicada no painel ainda.</p> : <div>{noticias.map((noticia) => {
            const item = daNoticia(noticia)
            return <label key={noticia.slug}><input type="checkbox" checked={edicao.noticias.some((escolhido) => escolhido.link === item.link)} onChange={() => alternar('noticias', item)} /><span>{noticia.title}<small>{formatarData(noticia.date)} · {noticia.source}</small></span></label>
          })}</div>}
        </fieldset>

        <label className="newsletter-convite"><input type="checkbox" checked={edicao.convite_diagnostico} onChange={(evento) => muda('convite_diagnostico', evento.target.checked)} /> Incluir o convite para o diagnóstico gratuito no fim</label>

        {erro && <p className="form-error" role="alert">{erro}</p>}
        {aviso && <p className={aviso.tipo === 'ok' ? 'success-message' : 'form-error'} role={aviso.tipo === 'ok' ? 'status' : 'alert'}>{aviso.tipo === 'ok' && <Check size={16} aria-hidden="true" />} {aviso.texto}</p>}

        <div className="admin-actions newsletter-acoes">
          <label className="admin-field">Enviar o teste para
            <input type="email" value={para} placeholder="seu e-mail do painel" onChange={(evento) => setPara(evento.target.value)} />
          </label>
          <button type="button" className="button-secondary" disabled={Boolean(erro) || ocupado || !situacao?.configurado} onClick={enviarTeste}><Mail size={14} /> Enviar teste</button>
          <button type="button" className="button-primary" disabled={Boolean(erro) || ocupado || !situacao?.configurado || situacao.enviando || !situacao.inscritos} onClick={disparar}><Send size={14} /> Enviar para {situacao ? situacao.inscritos : '…'} {situacao?.inscritos === 1 ? 'inscrito' : 'inscritos'}</button>
          <button type="button" className="button-secondary" onClick={recomecar}><RotateCcw size={14} /> Voltar ao modelo</button>
        </div>
      </section>

      <section className="newsletter-previa" aria-label="Prévia do e-mail">
        <p className="admin-muted">Prévia de como o e-mail chega. Os links do blog levam utm_source=newsletter e aparecem em Métricas → Campanhas.</p>
        <iframe title="Prévia do e-mail da newsletter" srcDoc={previa} sandbox="" />
      </section>
    </div>

    <h2 className="admin-secao-titulo">Edições enviadas <b>{situacao?.edicoes.length ?? 0}</b></h2>
    {!situacao?.edicoes.length ? <p className="admin-muted">Nenhuma edição enviada ainda. Os e-mails de teste não entram aqui.</p> : <div className="metricas-artigos-rolagem newsletter-historico"><table>
      <thead><tr><th scope="col">Assunto</th><th scope="col">Quando</th><th scope="col">Situação</th><th scope="col" className="numero">Enviados</th><th scope="col" className="numero">Falhas</th><th scope="col">Por</th></tr></thead>
      <tbody>{situacao.edicoes.map((item) => <tr key={item.id}>
        <td>{item.assunto}</td>
        <td>{new Date(item.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
        <td>{STATUS[item.status] ?? item.status}</td>
        <td className="numero">{item.enviados} / {item.total}</td>
        <td className="numero">{item.falhas}</td>
        <td>{item.enviada_por}</td>
      </tr>)}</tbody>
    </table></div>}
  </div>
}
