import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/hanken-grotesk/wght.css'
import './index.css'
import App from './App.tsx'
import { InitialDataContext } from './lib/initialData'

const container = document.getElementById('root')!
const initialData = window.__INITIAL_DATA__ ?? null

const app = (
  <StrictMode>
    <InitialDataContext value={initialData}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </InitialDataContext>
  </StrictMode>
)

// Hidrata solo si el HTML se prerenderizó para esta misma ruta.
// Si no (p. ej. 404.html servido para un artículo publicado después del último build),
// se descarta el HTML y se renderiza en el cliente.
if (initialData?.path === window.location.pathname && container.hasChildNodes()) {
  hydrateRoot(container, app)
} else {
  container.textContent = ''
  createRoot(container).render(app)
}
