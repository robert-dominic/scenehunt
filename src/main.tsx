import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/sofia-sans';
import '@fontsource-variable/sofia-sans-extra-condensed';
import './index.css';
import { App } from './App';
import { initLibrary } from './store/library';
import { initPwa } from './store/pwa';
import { initReleases } from './store/releases';
import { initTheme } from './store/settings';

initTheme();
initPwa();
initLibrary();
initReleases();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
