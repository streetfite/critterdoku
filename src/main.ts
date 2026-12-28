import './styles.css';
import { loadSave } from './game/storage';
import { CritterdokuApp } from './ui/screens';

const root = document.getElementById('app');
if (root) {
  const save = loadSave();
  new CritterdokuApp(root, save);
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore SW registration failure on unsupported hosts
    });
  });
}
