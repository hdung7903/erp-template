/** Safe message extraction for `catch (e)` blocks where `e` is `unknown`. */
export function getErrorMessage(error: unknown, fallback = ''): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return fallback;
}
