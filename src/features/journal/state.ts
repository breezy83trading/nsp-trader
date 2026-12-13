import { signal } from '@preact/signals';
import { EMPTY_FILTER, type JournalFilter } from '../../core/journal';

export type JournalView = { kind: 'list' } | { kind: 'new' } | { kind: 'edit'; id: string } | { kind: 'detail'; id: string };

export const journalView = signal<JournalView>({ kind: 'list' });
export const journalFilter = signal<JournalFilter>({ ...EMPTY_FILTER });

export function openView(v: JournalView) {
  journalView.value = v;
  window.scrollTo({ top: 0 });
}
