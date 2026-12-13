import { signal } from '@preact/signals';

export type Route = 'checklist' | 'lots' | 'journal' | 'stats' | 'guide' | 'settings' | 'design' | 'whatsnew';
const ROUTES: Route[] = ['checklist', 'lots', 'journal', 'stats', 'guide', 'settings', 'design', 'whatsnew'];

function fromHash(): Route {
  const h = location.hash.replace(/^#\/?/, '') as Route;
  return ROUTES.includes(h) ? h : 'checklist';
}

export const route = signal<Route>(typeof location !== 'undefined' ? fromHash() : 'checklist');

export function go(r: Route) {
  if (route.value === r) return;
  route.value = r;
  history.replaceState(null, '', `#/${r}`);
  window.scrollTo({ top: 0 });
}

if (typeof window !== 'undefined') window.addEventListener('hashchange', () => (route.value = fromHash()));
