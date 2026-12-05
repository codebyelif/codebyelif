import { render } from 'preact';
import '@fontsource/anton/latin.css';
import '@fontsource/anton/latin-ext.css';
import '@fontsource-variable/manrope/index.css';
import '../design/tokens.css';
import '../design/ui.css';
import './app.css';
import { boot } from './store';
import { App } from './ui/App';

render(<App />, document.getElementById('app')!);
boot();

// Çevrimdışı oyun: yalnızca üst pencerede ve üretim derlemesinde (önizleme çerçevesinde service worker yok)
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.self === window.top) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true })).catch(() => {});
}
