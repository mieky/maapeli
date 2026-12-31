import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { arrive } from './move';
import { App } from './ui/App';
import { TestMode } from './ui/TestMode';
import './ui/theme';
import '@fontsource-variable/bricolage-grotesque';
import './styles.css';

const start = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {new URLSearchParams(location.search).has('testmode') ? <TestMode /> : <App />}
  </StrictMode>,
);

void arrive().then((reloading) => { if (!reloading) start(); });
