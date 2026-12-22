import { AbstractControl, ValidationErrors } from '@angular/forms';

/**
 * Letters and digits of every language, plus the punctuation real book titles
 * need (My Sister’s Keeper, Uzumaki: Spiral into Horror, H.P. Lovecraft).
 */
const NOT_ALLOWED = /[^\p{L}\p{M}\p{N}\s'’.,:\-]/gu;
export const ALLOWED_PUNCTUATION = "' ’ . , : -";

export const hasSpecialCharacters = (value: string): boolean =>
  value.search(NOT_ALLOWED) >= 0;

/** Single line: no special characters, leading spaces or repeated spaces. */
export const cleanText = (value: string): string =>
  value.replace(NOT_ALLOWED, '').replace(/\s+/g, ' ').trimStart();

export type AccountField = 'username' | 'email' | 'identifier' | 'password';

/** Characters each account field refuses. Spaces are handled separately. */
const ACCOUNT_NOT_ALLOWED: Record<AccountField, RegExp> = {
  username: /[^\p{L}\p{M}\p{N}\s_.-]/gu,
  email: /[^A-Za-z0-9\s@._%+-]/g,
  // Login accepts a username (which may be Thai) or an email address.
  identifier: /[^\p{L}\p{M}\p{N}\s@._%+-]/gu,
  password: /[\u0E00-\u0E7F]/g,
};

export const hasRefusedCharacters = (
  value: string,
  field: AccountField,
): boolean => value.search(ACCOUNT_NOT_ALLOWED[field]) >= 0;

/** Names and emails hold no spaces; passwords may, but not leading or repeated ones. */
export const cleanAccount = (value: string, field: AccountField): string => {
  const kept = value.replace(ACCOUNT_NOT_ALLOWED[field], '');
  return field === 'password'
    ? kept.replace(/\s+/g, ' ').trimStart()
    : kept.replace(/\s+/g, '');
};

/** Several lines: also keeps line breaks, with at most one blank line. */
export const cleanMultiline = (value: string): string =>
  value
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimStart();

/** Turns typed text into 1,234.5 form. Keeps an unfinished decimal such as "12.". */
export function formatTyped(value: string, decimals: number): string {
  const plain = value
    .replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50))
    .replace(/[^\d.]/g, '');
  if (!plain) return '';
  const [whole, ...rest] = plain.split('.');
  const digits = whole.replace(/^0+(?=\d)/, '').slice(0, 9) || '0';
  const grouped = digits.replace(/\B(?=(\d{3})+$)/g, ',');
  return rest.length && decimals
    ? `${grouped}.${rest.join('').slice(0, decimals)}`
    : grouped;
}

export const parseFormatted = (value: string): number | null =>
  value ? Number(value.replace(/,/g, '')) : null;

export const formatFixed = (value: number, decimals: number): string =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

/** Rejects values made only of spaces, line breaks or invisible characters. */
export const notBlank = (control: AbstractControl): ValidationErrors | null =>
  /[\p{L}\p{N}\p{P}\p{S}]/u.test(control.value ?? '') ? null : { blank: true };

export const noSpecialCharacters = (
  control: AbstractControl,
): ValidationErrors | null =>
  hasSpecialCharacters(control.value ?? '') ? { special: true } : null;

const EMAIL =
  /^(?!.*\.\.)[A-Za-z0-9_%+-][A-Za-z0-9._%+-]*(?<!\.)@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
/** Providers with one address ending, and providers that also use country endings. */
const COM_ONLY = ['gmail', 'icloud'];
const COM_OR_COUNTRY = ['hotmail', 'outlook', 'yahoo', 'live'];
const COUNTRY_ENDING = /^(?:com|(?:com?\.)?(?!co$|cm$|om$)[a-z]{2})$/;

/** Any real provider is accepted; well-known ones must also end correctly (not gmail.con). */
export const emailFormat = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value: string = (control.value ?? '').trim();
  if (!value) return null;
  if (!EMAIL.test(value)) return { email: true };
  const domain = value.slice(value.indexOf('@') + 1).toLowerCase();
  const provider = domain.slice(0, domain.indexOf('.'));
  const ending = domain.slice(provider.length + 1);
  const wrong =
    (COM_ONLY.includes(provider) && ending !== 'com') ||
    (COM_OR_COUNTRY.includes(provider) && !COUNTRY_ENDING.test(ending));
  return wrong ? { provider: `${provider}.com` } : null;
};

/** At login only something containing @ has to look like an email address. */
export const identifierFormat = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value: string = (control.value ?? '').trim();
  return value.includes('@') && !EMAIL.test(value) ? { email: true } : null;
};

export const noThai = (control: AbstractControl): ValidationErrors | null =>
  /[\u0E00-\u0E7F]/.test(control.value ?? '') ? { thai: true } : null;
