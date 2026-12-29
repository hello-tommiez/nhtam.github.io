import '@fontsource-variable/grandstander/wght.css'
import '@fontsource/dela-gothic-one/400.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AboutPage from './AboutPage'

// The CMS saves through the dev server, so it is left out of the published site.
const CmsAbout = import.meta.env.DEV ? lazy(() => import('./cms/CmsAbout')) : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense>
        <Routes>
          <Route path="/" element={<AboutPage />} />
          {CmsAbout && <Route path="/cms/about" element={<CmsAbout />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>,
)
