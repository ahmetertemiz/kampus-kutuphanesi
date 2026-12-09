import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { OturumProvider } from './context/OturumContext'
import './style.css'

const kok = document.getElementById('root')
if (!kok) throw new Error('Uygulama kökü bulunamadı.')

createRoot(kok).render(
  <StrictMode>
    <BrowserRouter>
      <OturumProvider><App /></OturumProvider>
    </BrowserRouter>
  </StrictMode>,
)
