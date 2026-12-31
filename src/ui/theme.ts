export type Theme = 'light' | 'dark';
const KEY = 'maapeli.theme';
const device = window.matchMedia('(prefers-color-scheme: dark)');

const deviceTheme = (): Theme => (device.matches ? 'dark' : 'light');
function saved(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch { return null; }
}

/** The theme on screen. index.html sets it before the first paint, so that the page does not flash. */
export const theme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

function show(to: Theme): void {
  document.documentElement.dataset.theme = to;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', to === 'dark' ? '#0f2433' : '#c5e4ee');
}
show(saved() ?? deviceTheme());

/** Choosing what the device has anyway means following the device again. */
export function changeTheme(to: Theme): void {
  show(to);
  try {
    if (to === deviceTheme()) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, to);
  } catch { /* no storage: lasts until the page is closed */ }
}

/** Calls back when the device changes its theme, e.g. in the evening. Returns the way to stop. */
export function onDeviceTheme(changed: () => void): () => void {
  const f = () => { show(saved() ?? deviceTheme()); changed(); };
  device.addEventListener('change', f);
  return () => device.removeEventListener('change', f);
}
