import { BarChart3, BookOpen, Calculator, ListChecks, NotebookPen, Settings as Gear, ChevronLeft } from 'lucide-preact';
import { route, go, type Route } from './router';
import { t } from './i18n';
import { Logo } from './ui/Logo';
import { ToastHost } from './ui/toast';
import { UpdateBar } from './ui/pwa';
import { tap } from './ui/haptics';
import { DesignSystem } from './features/settings/DesignSystem';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { Placeholder } from './features/Placeholder';
import { WhatsNew } from './features/settings/WhatsNew';
import { LotsScreen } from './features/lots/LotsScreen';
import { ChecklistScreen, miniScore } from './features/checklist/ChecklistScreen';
import { Ring } from './ui/components';
import { JournalScreen } from './features/journal/JournalScreen';
import { StatsScreen } from './features/stats/StatsScreen';
import { GuideScreen } from './features/guide/GuideScreen';
import { guideView } from './features/guide/state';
import { journalView } from './features/journal/state';
import { Onboarding } from './features/onboarding/Onboarding';
import { loadError, ready, settings } from './state/store';

const TABS: { id: Route; key: string; Icon: typeof ListChecks }[] = [
  { id: 'checklist', key: 'tab.checklist', Icon: ListChecks },
  { id: 'lots', key: 'tab.lots', Icon: Calculator },
  { id: 'journal', key: 'tab.journal', Icon: NotebookPen },
  { id: 'stats', key: 'tab.stats', Icon: BarChart3 },
  { id: 'guide', key: 'tab.guide', Icon: BookOpen },
];

const TITLE: Record<Route, string> = {
  checklist: 'checklist.title',
  lots: 'lots.title',
  journal: 'tab.journal',
  stats: 'tab.stats',
  guide: 'guide.title',
  settings: 'settings.title',
  design: 'ds.title',
  whatsnew: 'set.whatsNew',
};

function Screen({ r }: { r: Route }) {
  switch (r) {
    case 'settings':
      return <SettingsScreen />;
    case 'design':
      return <DesignSystem />;
    case 'whatsnew':
      return <WhatsNew />;
    case 'lots':
      return <LotsScreen />;
    case 'checklist':
      return <ChecklistScreen />;
    case 'journal':
      return <JournalScreen />;
    case 'stats':
      return <StatsScreen />;
    case 'guide':
      return <GuideScreen />;
    default:
      return <Placeholder route={r} />;
  }
}

export function App() {
  if (loadError.value) return <p class="disclaimer" role="alert">{t('err.db')}</p>;
  if (!ready.value) return null;
  if (!settings.value!.onboarded) return <Onboarding />;
  const r = route.value;
  const isSub = r === 'settings' || r === 'design' || r === 'whatsnew';
  return (
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          {isSub ? (
            <button class="icon-btn" aria-label={t('action.back')} onClick={() => go(r === 'settings' ? 'checklist' : 'settings')}>
              <ChevronLeft size={22} />
            </button>
          ) : (
            <Logo size={36} />
          )}
          <h1>{t(TITLE[r])}</h1>
        </div>
        {!isSub && (
          <div class="row" style="flex-wrap:nowrap;gap:8px">
            {r === 'checklist' && miniScore.value && (
              <button
                class="mini-ring"
                aria-label={t('checklist.scoreAria', { done: miniScore.value.done, total: miniScore.value.total })}
                onClick={() => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
              >
                <Ring
                  value={miniScore.value.done}
                  total={miniScore.value.total}
                  size={44}
                  ariaLabel=""
                  label={<strong class="num" style="font-size:13px">{miniScore.value.done}/{miniScore.value.total}</strong>}
                />
              </button>
            )}
            <button class="icon-btn" aria-label={t('action.settings')} onClick={() => go('settings')}>
              <Gear size={22} />
            </button>
          </div>
        )}
      </header>

      <main class="main" id="main">
        <div class="screen" key={r}>
          <Screen r={r} />
        </div>
        <p class="disclaimer">{t('app.disclaimer')}</p>
      </main>

      <nav class="nav" aria-label="NSP Trader">
        <ul>
          {TABS.map(({ id, key, Icon }) => (
            <li>
              <button
                aria-current={r === id ? 'page' : undefined}
                onClick={() => {
                  tap(6);
                  // toccare di nuovo il Diario torna alla lista
                  if (id === 'journal' && (r === 'journal' || journalView.value.kind !== 'list')) journalView.value = { kind: 'list' };
                  if (id === 'guide' && r === 'guide') guideView.value = { kind: 'home' };
                  go(id);
                }}
              >
                <Icon size={24} strokeWidth={r === id ? 2.4 : 2} aria-hidden="true" />
                <span>{t(key)}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <UpdateBar />
      <ToastHost />
    </div>
  );
}
