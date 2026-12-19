import { dictionaries, type MessageKey } from './messages';

/**
 * Non-React translator for code that runs outside components (toasts in stores/services,
 * helpers, validation). Reads the locale mirrored from the I18nProvider; defaults to vi.
 */
export type RuntimeLocale = keyof typeof dictionaries;

let current: RuntimeLocale = 'vi';

export function setRuntimeLocale(locale: RuntimeLocale): void {
  current = locale;
}

export function getRuntimeLocale(): RuntimeLocale {
  return current;
}

export function tr(key: MessageKey, params?: Record<string, string | number>): string {
  let msg: string = dictionaries[current][key] ?? dictionaries.vi[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) msg = msg.split(`{${k}}`).join(String(v));
  }
  return msg;
}

/**
 * Build a label map whose values are resolved lazily on every read, so module-level label
 * tables follow the active locale (`Object.entries`/index access both work).
 */
export function lazyLabels<K extends string>(
  keys: Partial<Record<K, MessageKey>>,
  statics: Partial<Record<K, string>> = {},
): Record<K, string> {
  const out = {} as Record<K, string>;
  for (const k of Object.keys(statics) as K[]) {
    Object.defineProperty(out, k, { enumerable: true, value: statics[k] });
  }
  for (const k of Object.keys(keys) as K[]) {
    const key = keys[k] as MessageKey;
    Object.defineProperty(out, k, { enumerable: true, get: () => tr(key) });
  }
  return out;
}
