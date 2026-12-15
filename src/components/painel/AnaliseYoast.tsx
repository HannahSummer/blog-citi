import { useEffect, useState } from 'react'
import type { AnaliseYoast as Analise, EntradaArtigo, EntradaNoticia, NivelYoast, NotaYoast } from '../../lib/yoast'

// Análise do Yoast SEO no painel. O módulo (pacote yoastseo, ~1 MB) só é baixado quando o
// formulário abre, e a nota é recalculada pouco depois de a pessoa parar de digitar.
type Props = { tipo: 'artigo'; dados: EntradaArtigo } | { tipo: 'noticia'; dados: EntradaNoticia }

const ESPERA_MS = 600
const rotulo: Record<NivelYoast, string> = { bom: 'Bom', ok: 'Pode melhorar', ruim: 'Precisa de atenção' }

export function AnaliseYoast(props: Props) {
  const [analise, setAnalise] = useState<Analise | null>(null)
  const [erro, setErro] = useState('')
  const chave = JSON.stringify(props)

  useEffect(() => {
    let ativo = true
    const espera = window.setTimeout(() => {
      import('../../lib/yoast')
        .then((yoast) => {
          if (!ativo) return
          setAnalise(props.tipo === 'artigo' ? yoast.analisarArtigo(props.dados) : yoast.analisarNoticia(props.dados))
          setErro('')
        })
        .catch(() => ativo && setErro('Não foi possível carregar a análise do Yoast. Recarregue a página.'))
    }, ESPERA_MS)
    return () => { ativo = false; window.clearTimeout(espera) }
    // A chave resume todos os campos analisados.
  }, [chave])

  return <section className="yoast" aria-label="Análise do Yoast SEO">
    <header className="yoast-topo">
      <strong>Análise Yoast SEO</strong>
      <span className="admin-muted">{props.tipo === 'artigo' ? 'A frase-chave é a primeira palavra-chave. Mire no verde, mas o texto claro para o leitor vem antes da nota.' : 'Notícias não têm página própria, então só a legibilidade se aplica.'}</span>
    </header>
    {erro && <p className="form-error">{erro}</p>}
    {!analise && !erro && <p className="admin-muted">Analisando…</p>}
    {analise && <div className="yoast-notas">
      {props.tipo === 'artigo' && (analise.seo
        ? <Bloco titulo="SEO" nota={analise.seo} />
        : <p className="yoast-vazio"><Ponto nivel="ruim" /> SEO: preencha as palavras-chave para analisar.</p>)}
      <Bloco titulo="Legibilidade" nota={analise.legibilidade} />
    </div>}
  </section>
}

function Ponto({ nivel }: { nivel: NivelYoast }) {
  return <span className={`yoast-ponto yoast-${nivel}`} aria-label={rotulo[nivel]} role="img" />
}

function Bloco({ titulo, nota }: { titulo: string; nota: NotaYoast }) {
  // Primeiro o que precisa de atenção; os itens verdes ficam recolhidos.
  const pendentes = nota.itens.filter((item) => item.nivel !== 'bom').sort((a, b) => a.nota - b.nota)
  const bons = nota.itens.filter((item) => item.nivel === 'bom')
  return <div className="yoast-bloco">
    <p className="yoast-nota"><Ponto nivel={nota.nivel} /> {titulo} <strong>{nota.nota}</strong><span className="admin-muted">/100 · {rotulo[nota.nivel]}</span></p>
    {pendentes.length > 0 && <ul className="yoast-itens">
      {pendentes.map((item) => <li key={item.id}><Ponto nivel={item.nivel} /> <span><strong>{item.nome}:</strong> {item.dica || item.original}</span></li>)}
    </ul>}
    {bons.length > 0 && <details className="yoast-verdes"><summary>{bons.length} {bons.length === 1 ? 'item' : 'itens'} ok</summary>
      <ul className="yoast-itens">{bons.map((item) => <li key={item.id}><Ponto nivel="bom" /> {item.nome}</li>)}</ul>
    </details>}
  </div>
}
