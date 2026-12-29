import '@fontsource-variable/grandstander/wght.css'
import '@fontsource/dela-gothic-one/400.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import CmsAbout from './cms/CmsAbout'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/cms/about" element={<CmsAbout />} />
        <Route path="*" element={<Navigate to="/cms/about" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
