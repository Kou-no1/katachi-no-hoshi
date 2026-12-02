import { FULL_JOURNAL, recoverInterruptedRestore, withRestoreLock } from './restore-transaction';

/** Only a pending restore waits at startup. Other tabs refresh their cached
 * workshop, stars and portal settings after a replacement commits. */
export function recoverOnLoad(): Promise<void> | undefined {
  if (typeof window === 'undefined') return;
  const subscribe = () =>
    window.addEventListener('storage', (event) => {
      if (event.key === FULL_JOURNAL && event.oldValue && event.newValue === null)
        window.location.reload();
    });
  try {
    if (window.localStorage.getItem(FULL_JOURNAL)) {
      return withRestoreLock(() => recoverInterruptedRestore(window.localStorage)).then(
        subscribe,
        subscribe
      );
    }
  } catch {
    /* Read-only storage can still provide the previous session. */
  }
  subscribe();
}
