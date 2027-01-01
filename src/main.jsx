import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/outfit/latin-400.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/outfit/latin-600.css';
import '@fontsource/outfit/latin-700.css';
import './styles.css';
import { App } from './App';

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.register('/sw.js').then((registration) => {
    let isReloading = false;
    const reloadForUpdate = () => {
      if (isReloading) return;
      isReloading = true;
      window.location.reload();
    };
    const getBuildAssets = (documentToCheck) => [
      documentToCheck.querySelector('script[type="module"][src]')?.getAttribute('src'),
      ...Array.from(documentToCheck.querySelectorAll('link[rel="stylesheet"][href]'))
        .map((link) => link.getAttribute('href')),
    ].filter(Boolean).sort().join('|');

    const checkForUpdates = () => {
      registration.update().catch((error) => {
        if (navigator.onLine) console.error('Fitrielle service worker update check failed:', error);
      });

      fetch('/', { cache: 'no-store' }).then((response) => {
        if (!response.ok) throw new Error(`Build check returned HTTP ${response.status}`);
        return response.text();
      }).then((html) => {
        const deployedDocument = new DOMParser().parseFromString(html, 'text/html');
        if (getBuildAssets(deployedDocument) !== getBuildAssets(document)) reloadForUpdate();
      }).catch((error) => {
        if (navigator.onLine) console.error('Fitrielle deployed build check failed:', error);
      });
    };

    checkForUpdates();
    window.setInterval(checkForUpdates, 60_000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkForUpdates();
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) reloadForUpdate();
    });
  }).catch((error) => {
    console.error('Fitrielle service worker registration failed:', error);
  });
}
