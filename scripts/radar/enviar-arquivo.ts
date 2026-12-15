/**
 * Envia ao painel as notícias de um arquivo de sugestões escrito à mão (radar/sugestoes/semana-AAAA-MM-DD.json).
 * Elas entram como `pendente`: alguém da equipe revisa e aprova em /blog/admin/noticias antes de irem ao ar.
 *
 *   npm run radar:enviar -- radar/sugestoes/semana-2026-12-07.json
 *
 * Precisa de API_URL (endereço da API, sem /api) e RADAR_TOKEN no .env da raiz (o .env não vai para o git).
 * O token é o mesmo do serviço da API no Coolify. Nunca coloque esse token no site nem em commits.
 */
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { apiConfigurada, enviarSugestoes, type SugestaoNoticia } from './enviar'

try { process.loadEnvFile('.env') } catch { /* sem .env: usa só as variáveis do ambiente */ }

const arquivo = process.argv[2]
if (!arquivo) {
  console.error('Informe o arquivo: npm run radar:enviar -- radar/sugestoes/semana-AAAA-MM-DD.json')
  process.exit(1)
}
if (!apiConfigurada()) {
  console.error('Faltam API_URL e/ou RADAR_TOKEN no .env. Nada foi enviado.')
  process.exit(1)
}

// A semana vem do nome do arquivo; o título original, se faltar, é o próprio título.
const semana = basename(arquivo).match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? new Date().toISOString().slice(0, 10)
const itens = JSON.parse(readFileSync(arquivo, 'utf8')) as Partial<SugestaoNoticia>[]
const sugestoes = itens.map((item) => ({
  semana,
  titulo_original: item.titulo ?? '',
  trecho_feed: null,
  motivo: 'Escrita pela equipe',
  pontuacao: null,
  ...item,
})) as SugestaoNoticia[]

const { enviadas, repetidas, erros } = await enviarSugestoes(sugestoes)
console.log(`Enviadas: ${enviadas} · já existiam: ${repetidas} · com erro: ${erros.length}`)
for (const erro of erros) console.log(`  - ${erro}`)
if (enviadas) console.log('Revise e aprove em /blog/admin/noticias para irem ao ar.')
process.exit(erros.length ? 1 : 0)
