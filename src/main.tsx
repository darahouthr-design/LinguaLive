import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshed = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !refreshed) {
        refreshed = true;
        window.location.reload();
      }
    });
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        void reg.update();
      })
      .catch(() => {
        // Ignore service worker registration errors in unsupported environments
      });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
