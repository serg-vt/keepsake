import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter keeps the UI in sync with the URL (/albums/123 …). */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
