// Localisation. Interface text goes through t(); translations live in src/i18n/<lang>.ts, keyed by the
// English text, so a missing line simply shows in English. Mods can add or override strings with "lang".
import { ES } from '../i18n/es';
import { FR } from '../i18n/fr';
import { CONTENT_ES, CONTENT_FR } from '../i18n/content';
import { DIALOGUE_ES, DIALOGUE_FR } from '../i18n/dialogue';
import { CONTENT_DE, CONTENT_JA } from '../i18n/content2';
import { DIALOGUE_DE, DIALOGUE_JA, EXTRA_ES, EXTRA_FR, EXTRA_DE, EXTRA_JA } from '../i18n/dialogue2';
import { setNameHook } from '../data/items';

export const LANGS: [string, string][] = [['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['ja', '日本語']];
const TABLES: Record<string, Record<string, string>> = { en: {}, es: { ...EXTRA_ES, ...DIALOGUE_ES, ...CONTENT_ES, ...ES }, fr: { ...EXTRA_FR, ...DIALOGUE_FR, ...CONTENT_FR, ...FR }, de: { ...EXTRA_DE, ...DIALOGUE_DE, ...CONTENT_DE }, ja: { ...EXTRA_JA, ...DIALOGUE_JA, ...CONTENT_JA } };
let lang = 'en';
export function setLang(l: string) { lang = TABLES[l] ? l : 'en'; document.documentElement.lang = lang; setNameHook((x) => t(x)); }
export function getLang() { return lang; }
/** Translate an interface string. `{n}`-style placeholders are filled from vars. */
const MISSING = new Set<string>();
/** Untranslated strings seen in the current language (for the translation editor). */
export function missingStrings() { return [...MISSING]; }
export function t(s: string, vars?: Record<string, string | number>): string {
  const hit = TABLES[lang]?.[s];
  if (hit === undefined && lang !== 'en' && /[a-z]{3}/i.test(s) && MISSING.size < 2000) MISSING.add(s);
  let out = hit ?? s;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v));
  return out;
}
/** Mods can ship translations: { "lang": { "es": { "English text": "Texto" } } }. */
export function addStrings(l: string, table: Record<string, string>) { TABLES[l] = { ...(TABLES[l] || {}), ...table }; if (!LANGS.some(([k]) => k === l)) LANGS.push([l, l.toUpperCase()]); }
