import { BarChart3, BookOpen, Calculator, Hammer, NotebookPen, Plus } from 'lucide-preact';
import type { Route } from '../router';
import { t } from '../i18n';
import { Button, EmptyState } from '../ui/components';

/** Schermate temporanee finché ogni pezzo non viene costruito. */
export function Placeholder({ route }: { route: Route }) {
  const iconStyle = 'color:var(--gold)';
  if (route === 'journal')
    return (
      <EmptyState
        icon={<NotebookPen size={56} style={iconStyle} strokeWidth={1.5} aria-hidden="true" />}
        title={t('journal.emptyTitle')}
        body={t('journal.emptyBody')}
        action={
          <Button variant="primary" size="lg">
            <Plus size={20} aria-hidden="true" />
            {t('journal.add')}
          </Button>
        }
      />
    );
  if (route === 'stats')
    return <EmptyState icon={<BarChart3 size={56} style={iconStyle} strokeWidth={1.5} aria-hidden="true" />} title={t('stats.emptyTitle')} body={t('stats.emptyBody')} />;
  const Icon = route === 'lots' ? Calculator : route === 'guide' ? BookOpen : Hammer;
  return <EmptyState icon={<Icon size={56} style={iconStyle} strokeWidth={1.5} aria-hidden="true" />} title={t('common.comingSoon')} body={t('common.comingSoonBody')} />;
}
