import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { TestMode } from './ui/TestMode';
import './ui/theme';
import '@fontsource-variable/bricolage-grotesque';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {new URLSearchParams(location.search).has('testmode') ? <TestMode /> : <App />}
  </StrictMode>,
);
