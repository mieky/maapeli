import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { arrive } from './move';
import { codeIn, MARK } from './transfer';
import { App } from './ui/App';
import { Arrival } from './ui/Transfer';
import { TestMode } from './ui/TestMode';
import './ui/theme';
import '@fontsource-variable/bricolage-grotesque';
import './styles.css';

// Progress from another device: asked about first, and then the address is an ordinary one again
const code = codeIn(location.hash);
if (location.hash.startsWith(MARK)) history.replaceState(null, '', location.pathname + location.search);
// The same link opened where the game is already open
window.addEventListener('hashchange', () => { if (location.hash.startsWith(MARK)) location.reload(); });

const start = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {new URLSearchParams(location.search).has('testmode') ? <TestMode /> : code !== null ? <Arrival code={code} /> : <App />}
  </StrictMode>,
);

void arrive().then((reloading) => { if (!reloading) start(); });
