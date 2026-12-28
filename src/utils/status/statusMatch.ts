/**
 * DUP-08: one place for status comparisons and option keys.
 * The backend stores most statuses as free text (see docs/backend-gaps.md),
 * so the same value can arrive as "DRAFT" or "draft"; compare without case.
 */

/** True when `value` is a string equal to `expected`, ignoring case. */
export const isStatus = (value: unknown, expected: string): boolean =>
  typeof value === "string" && value.toUpperCase() === expected.toUpperCase();

/** i18n key of a status option: `forms.options.<lowercase status>`. */
export const statusOptionKey = (status: unknown): string =>
  `forms.options.${String(status).toLowerCase()}`;
