import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './style.css';

const kok = document.getElementById('root');
if (!kok) throw new Error('Uygulama kökü bulunamadı.');

createRoot(kok).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
