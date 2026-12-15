import { chamarApi } from '../lib/api'
import type { EdicaoNewsletter } from '../lib/newsletter-email'
import { lerToken } from './painel'

// Envio da newsletter pelo painel e cancelamento pelo link do e-mail. Ver docs/15-NEWSLETTER.md.

export interface EdicaoEnviada { id: string; criado_em: string; assunto: string; status: 'enviando' | 'concluida' | 'interrompida'; total: number; enviados: number; falhas: number; enviada_por: string; concluida_em: string | null }
export interface SituacaoNewsletter { configurado: boolean; remetente: string | null; inscritos: number; enviando: boolean; edicoes: EdicaoEnviada[] }

export const situacaoNewsletter = () => chamarApi<SituacaoNewsletter>('/admin/newsletter/envio', { token: lerToken() })
export const enviarTesteNewsletter = (edicao: EdicaoNewsletter, para: string) => chamarApi<{ para: string }>('/admin/newsletter/teste', { metodo: 'POST', corpo: { edicao, para }, token: lerToken() })
export const dispararNewsletter = (edicao: EdicaoNewsletter, confirmarTotal: number) => chamarApi<{ id: string; total: number }>('/admin/newsletter/envio', { metodo: 'POST', corpo: { edicao, confirmar_total: confirmarTotal }, token: lerToken() })
export const cancelarNewsletter = (token: string) => chamarApi<{ ok: true }>('/newsletter/cancelar', { metodo: 'POST', corpo: { token } })
