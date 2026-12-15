import { Navigate, Route, Routes } from 'react-router-dom'
import { SiteLayout } from './layouts/SiteLayout'
import { Home } from './pages/Home'
import { Artigos } from './pages/Artigos'
import { Artigo } from './pages/Artigo'
import { Noticias } from './pages/Noticias'
import { Diagnostico } from './pages/Diagnostico'
import { SobrePagina } from './pages/SobrePagina'
import { Momentos } from './pages/Momentos'
import { Momento } from './pages/Momento'
import { NotFound } from './pages/NotFound'
import { AdminNoticias } from './pages/admin/AdminNoticias'
import { AdminLeads } from './pages/admin/AdminLeads'
import { AdminArtigos } from './pages/admin/AdminArtigos'
import { AdminMetricas } from './pages/admin/AdminMetricas'
import { AdminNewsletter } from './pages/admin/AdminNewsletter'
import { NewsletterCancelar } from './pages/NewsletterCancelar'

export default function App() {
  return <Routes><Route path="/blog/admin" element={<Navigate to="/blog/admin/noticias" replace />} /><Route path="/blog/admin/noticias" element={<AdminNoticias />} /><Route path="/blog/admin/leads" element={<AdminLeads />} /><Route path="/blog/admin/artigos" element={<AdminArtigos />} /><Route path="/blog/admin/metricas" element={<AdminMetricas />} /><Route path="/blog/admin/newsletter" element={<AdminNewsletter />} /><Route element={<SiteLayout />}><Route path="/" element={<Navigate to="/blog" replace />} /><Route path="/blog" element={<Home />} /><Route path="/blog/artigos" element={<Artigos />} /><Route path="/blog/artigos/:slug" element={<Artigo />} /><Route path="/blog/noticias" element={<Noticias />} /><Route path="/blog/diagnostico" element={<Diagnostico />} /><Route path="/blog/newsletter/cancelar" element={<NewsletterCancelar />} /><Route path="/blog/destaques/*" element={<Navigate to="/blog/sobre" replace />} /><Route path="/blog/sobre/quem-somos" element={<SobrePagina />} /><Route path="/blog/sobre/:slug" element={<Momento />} /><Route path="/blog/sobre" element={<Momentos />} /><Route path="*" element={<NotFound />} /></Route></Routes>
}