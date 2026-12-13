import { Sparkles } from 'lucide-preact';
import { t } from '../../i18n';
import { Card } from '../../ui/components';
import { APP_VERSION } from '../../core/defaults';

/** Pagina "Novità". Ogni versione: titolo + punti nei file di traduzione (news.<versione>.<n>). */
const RELEASES: { version: string; date: string; items: number }[] = [
  { version: APP_VERSION, date: '2026-12', items: 2 },
  { version: '1.0.1', date: '2026-12', items: 3 },
  { version: '1.0.0', date: '2026-12', items: 4 },
];

export function WhatsNew() {
  return (
    <>
      {RELEASES.map((r) => (
        <Card glow="gold" title={<><Sparkles size={20} aria-hidden="true" style="color:var(--gold)" />v{r.version}</>}>
          <ul class="stack" style="padding-left:20px;margin:0;gap:8px">
            {Array.from({ length: r.items }, (_, i) => (
              <li>{t(`news.${r.version}.${i + 1}`)}</li>
            ))}
          </ul>
        </Card>
      ))}
    </>
  );
}
