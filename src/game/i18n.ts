// Localisation. Interface text goes through t(); translations live in src/i18n/<lang>.ts, keyed by the
// English text, so a missing line simply shows in English. Mods can add or override strings with "lang".
import { ES } from '../i18n/es';
import { FR } from '../i18n/fr';

export const LANGS: [string, string][] = [['en', 'English'], ['es', 'Español'], ['fr', 'Français']];
const TABLES: Record<string, Record<string, string>> = { en: {}, es: { ...ES }, fr: { ...FR } };
let lang = 'en';
export function setLang(l: string) { lang = TABLES[l] ? l : 'en'; document.documentElement.lang = lang; }
export function getLang() { return lang; }
/** Translate an interface string. `{n}`-style placeholders are filled from vars. */
export function t(s: string, vars?: Record<string, string | number>): string {
  let out = TABLES[lang]?.[s] ?? s;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v));
  return out;
}
/** Mods can ship translations: { "lang": { "es": { "English text": "Texto" } } }. */
export function addStrings(l: string, table: Record<string, string>) { TABLES[l] = { ...(TABLES[l] || {}), ...table }; if (!LANGS.some(([k]) => k === l)) LANGS.push([l, l.toUpperCase()]); }
