import { useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useSearchParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { cancelarNewsletter } from '../services/newsletter'

// Página aberta pelo link "Cancelar inscrição" do e-mail (?t=<código>).
// Pede um clique de confirmação: programas que verificam links nos e-mails não cancelam ninguém por engano.
export function NewsletterCancelar() {
  const [parametros] = useSearchParams()
  const token = parametros.get('t') ?? ''
  const [estado, setEstado] = useState<'inicio' | 'enviando' | 'feito' | 'erro'>('inicio')

  async function confirmar() {
    setEstado('enviando')
    try {
      await cancelarNewsletter(token)
      setEstado('feito')
    } catch {
      setEstado('erro')
    }
  }

  return <section className="not-found container newsletter-cancelar">
    <Helmet><title>Cancelar newsletter | Blog CITi</title><meta name="robots" content="noindex, nofollow" /></Helmet>
    <span className="eyebrow">Newsletter do Blog CITi</span>
    {estado === 'feito'
      ? <>
        <h1>Inscrição <strong>cancelada.</strong></h1>
        <p className="success-message"><Check size={18} aria-hidden="true" /> Você não vai mais receber a newsletter. Se mudar de ideia, é só se inscrever de novo no blog.</p>
        <Link className="button-primary" to="/blog">Voltar para o blog</Link>
      </>
      : <>
        <h1>Cancelar a <strong>newsletter?</strong></h1>
        <p>Ao confirmar, este e-mail deixa de receber as próximas edições. Os artigos continuam abertos no blog.</p>
        {!token && <p className="form-error" role="alert">Este link está incompleto. Use o link “Cancelar inscrição” do próprio e-mail.</p>}
        {estado === 'erro' && <p className="form-error" role="alert">Não conseguimos cancelar agora. Tente de novo em instantes ou responda o e-mail pedindo o cancelamento.</p>}
        <div className="cta-row">
          <button type="button" className="button-primary" disabled={!token || estado === 'enviando'} onClick={confirmar}>{estado === 'enviando' ? 'Cancelando…' : 'Confirmar cancelamento'}</button>
          <Link className="button-secondary" to="/blog">Continuar recebendo</Link>
        </div>
      </>}
  </section>
}
