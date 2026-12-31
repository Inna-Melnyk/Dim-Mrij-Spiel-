import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { watchForNewVersion } from './newVersion.ts';
import { NewVersionNotice } from './ui/hud/NewVersionNotice.tsx';
import './index.css';

watchForNewVersion();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
    <NewVersionNotice />
  </ErrorBoundary>
);
