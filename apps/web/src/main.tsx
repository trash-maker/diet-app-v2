import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
// Prima gli stili globali: i CSS modules dei componenti, caricati dopo, li possono specializzare.
import './styles/global.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Elemento #root non trovato');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
