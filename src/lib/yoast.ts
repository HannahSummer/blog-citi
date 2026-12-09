import { marked } from 'marked'
// Mesma análise do plugin Yoast SEO para WordPress (pacote oficial yoastseo).
// Usada pelo terminal (npm run seo) e pelo painel (artigos e notícias). No painel, este módulo é
// carregado só quando a análise aparece (import dinâmico): o pacote é grande e não vai para o site.
import { ContentAssessor, Paper, SeoAssessor } from 'yoastseo'
import PortugueseResearcher from 'yoastseo/build/languageProcessing/languages/pt/Researcher.js'

type Resultado = { getIdentifier: () => string; getScore: () => number; getText: () => string }
type Avaliador = { assess: (paper: unknown) => void; getValidResults: () => Resultado[]; calculateOverallScore: () => number }
type ClasseAvaliador = new (researcher: unknown) => Avaliador

const Researcher = (PortugueseResearcher as unknown as { default?: new (paper: unknown) => unknown }).default ?? (PortugueseResearcher as unknown as new (paper: unknown) => unknown)

// Nome de cada verificação em português (o pacote só traz os textos em inglês).
export const nomesYoast: Record<string, string> = {
  introductionKeyword: 'Frase-chave no primeiro parágrafo',
  keyphraseLength: 'Tamanho da frase-chave',
  keyphraseDensity: 'Frase-chave repetida no texto',
  metaDescriptionKeyword: 'Frase-chave na meta description',
  metaDescriptionLength: 'Tamanho da meta description',
  subheadingsKeyword: 'Frase-chave nos subtítulos',
  textCompetingLinks: 'Links que competem pela frase-chave',
  imageKeyphrase: 'Frase-chave no texto alternativo da capa',
  images: 'Imagens',
  textLength: 'Tamanho do texto',
  externalLinks: 'Links para outros sites (fontes)',
  keyphraseInSEOTitle: 'Frase-chave no título',
  internalLinks: 'Links para outros artigos do blog',
  titleWidth: 'Tamanho do título',
  slugKeyword: 'Frase-chave no endereço (slug)',
  singleH1: 'Um único título principal',
  subheadingsTooLong: 'Distribuição dos subtítulos',
  textParagraphTooLong: 'Tamanho dos parágrafos',
  textSentenceLength: 'Tamanho das frases',
  textTransitionWords: 'Palavras de transição',
  passiveVoice: 'Voz passiva',
  textPresence: 'Texto presente',
  sentenceBeginnings: 'Frases começando igual',
}

// O que fazer quando a verificação não está verde.
export const dicasYoast: Record<string, string> = {
  introductionKeyword: 'use a frase-chave no primeiro parágrafo, para o assunto ficar claro logo de início',
  keyphraseLength: 'use uma frase-chave de 1 a 4 palavras, a forma como as pessoas buscam',
  keyphraseDensity: 'repita a frase-chave algumas vezes ao longo do texto, sem forçar',
  metaDescriptionKeyword: 'inclua a frase-chave na descrição para o Google',
  metaDescriptionLength: 'deixe a descrição para o Google entre 120 e 156 caracteres',
  subheadingsKeyword: 'use a frase-chave (ou parte dela) em alguns subtítulos ##',
  textCompetingLinks: 'evite links com a própria frase-chave no texto do link',
  imageKeyphrase: 'a capa é uma ilustração abstrata; o texto alternativo deve descrevê-la, então pode ignorar este item',
  images: 'confira se o artigo tem capa',
  textLength: 'o texto está curto; o guia recomenda de 800 a 1.400 palavras',
  externalLinks: 'cite uma fonte externa com link quando houver dado, pesquisa ou ferramenta mencionada',
  keyphraseInSEOTitle: 'coloque a frase-chave no título, de preferência no começo',
  internalLinks: 'inclua links para outros artigos do blog',
  titleWidth: 'ajuste o tamanho do título (até 65 caracteres)',
  slugKeyword: 'use a frase-chave no endereço (ele sai do título; só mude antes de publicar)',
  singleH1: 'não use # no corpo; o título já é o título principal',
  subheadingsTooLong: 'divida trechos longos com mais subtítulos ##',
  textParagraphTooLong: 'quebre parágrafos longos (até umas 150 palavras)',
  textSentenceLength: 'encurte frases longas (mais de 20 palavras)',
  textTransitionWords: 'use mais palavras de ligação: porém, por isso, além disso, por exemplo, assim, no entanto',
  passiveVoice: 'prefira a voz ativa ("a equipe fez" em vez de "foi feito pela equipe")',
  sentenceBeginnings: 'evite várias frases seguidas começando com a mesma palavra',
  textPresence: 'escreva o texto',
}

export type NivelYoast = 'bom' | 'ok' | 'ruim'
export interface ItemYoast { id: string; nome: string; nota: number; nivel: NivelYoast; dica: string; original: string }
export interface NotaYoast { nota: number; nivel: NivelYoast; itens: ItemYoast[] }
export interface AnaliseYoast { fraseChave: string; seo: NotaYoast | null; legibilidade: NotaYoast }

// Mesmas cores do plugin: item de 8 a 10 é bom, de 5 a 7 pode melhorar, até 4 é problema.
// Nota geral (0 a 100): 70 ou mais é bom, de 40 a 69 pode melhorar.
export const nivelDoItem = (nota: number): NivelYoast => (nota >= 8 ? 'bom' : nota >= 5 ? 'ok' : 'ruim')
export const nivelGeral = (nota: number): NivelYoast => (nota >= 70 ? 'bom' : nota >= 40 ? 'ok' : 'ruim')

const semHtml = (texto: string) => texto.replace(/<[^>]+>/g, '').replace(/^[^:]+:\s*/, '')
const escapar = (texto: string) => texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function avaliar(Classe: unknown, paper: unknown): NotaYoast {
  const avaliador = new (Classe as ClasseAvaliador)(new Researcher(paper))
  avaliador.assess(paper)
  const nota = avaliador.calculateOverallScore()
  const itens = avaliador.getValidResults().map((resultado) => {
    const id = resultado.getIdentifier()
    return { id, nome: nomesYoast[id] ?? id, nota: resultado.getScore(), nivel: nivelDoItem(resultado.getScore()), dica: dicasYoast[id] ?? '', original: semHtml(resultado.getText()) }
  })
  return { nota, nivel: nivelGeral(nota), itens }
}

export interface EntradaArtigo { titulo: string; metaDescription: string; palavrasChave: string; corpo: string; slug: string; capa?: string; capaAlt?: string }

/** Artigo completo: SEO (com a frase-chave, a primeira de palavras-chave) e Legibilidade. */
export function analisarArtigo(artigo: EntradaArtigo): AnaliseYoast {
  const fraseChave = artigo.palavrasChave.split(',')[0]?.trim() ?? ''
  // A página real tem o título (h1) e a capa antes do texto.
  const capa = artigo.capa ? `<img src="${escapar(artigo.capa)}" alt="${escapar(artigo.capaAlt ?? '')}">` : ''
  const html = `<h1>${escapar(artigo.titulo)}</h1>${capa}${marked.parse(artigo.corpo, { async: false })}`
  const paper = new Paper(html, { keyword: fraseChave, title: artigo.titulo, description: artigo.metaDescription, slug: artigo.slug, locale: 'pt_BR', titleWidth: artigo.titulo.length * 9 })
  return { fraseChave, seo: fraseChave ? avaliar(SeoAssessor, paper) : null, legibilidade: avaliar(ContentAssessor, paper) }
}

export interface EntradaNoticia { titulo: string; resumo: string; por_que_importa: string }

/**
 * Notícia: só a Legibilidade do Yoast. As notícias não têm página própria, frase-chave nem
 * descrição para o Google, então a parte de SEO do plugin não se aplica a elas.
 */
export function analisarNoticia(noticia: EntradaNoticia): AnaliseYoast {
  const paragrafos = [noticia.resumo, noticia.por_que_importa].map((texto) => texto.trim()).filter(Boolean).map((texto) => `<p>${escapar(texto)}</p>`).join('')
  const paper = new Paper(`<h2>${escapar(noticia.titulo)}</h2>${paragrafos}`, { title: noticia.titulo, locale: 'pt_BR' })
  return { fraseChave: '', seo: null, legibilidade: avaliar(ContentAssessor, paper) }
}
