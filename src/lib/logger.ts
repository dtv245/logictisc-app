/**
 * CC-03: the one place the app writes diagnostics.
 *
 * Development and tests log to the console. Production builds stay quiet so
 * internal details (map state, storage errors) are not printed to end users;
 * user-facing failures are shown in the UI by the calling component.
 */
const enabled = (): boolean => !import.meta.env.PROD;

export const logger = {
  warn: (...args: unknown[]): void => {
    if (enabled()) console.warn(...args);
  },
  error: (...args: unknown[]): void => {
    if (enabled()) console.error(...args);
  },
};
