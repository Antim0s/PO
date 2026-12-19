import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import './index.css';
import { App } from './App';

const rootElement = document.getElementById('root');

if (!rootElement) {
    throw new Error('Nie znaleziono elementu #root w dokumencie HTML.');
}

createRoot(rootElement).render(
    <StrictMode>
        <App />
    </StrictMode>,
);