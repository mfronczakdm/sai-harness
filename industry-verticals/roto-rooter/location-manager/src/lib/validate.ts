import type { Control, FieldSpec } from './fieldSpec';
import { isEmail, isUrl, parseLink } from './link';

/** A plain-language problem with a field value, or undefined when it is fine. Empty values are always allowed. */
export function validate(control: Control, value: string, spec: FieldSpec): string | undefined {
  const v = (value ?? '').trim();
  if (!v) return undefined;
  const num = (integer: boolean) => {
    if (!/^-?\d+([.,]\d+)?$/.test(v)) return 'Enter a number.';
    const n = Number(v.replace(',', '.'));
    if (integer && !Number.isInteger(n)) return 'Enter a whole number.';
    if (spec.min !== undefined && n < spec.min) return `Must be ${spec.min} or more.`;
    if (spec.max !== undefined && n > spec.max) return `Must be ${spec.max} or less.`;
    return undefined;
  };
  switch (control) {
    case 'integer':
      return num(true);
    case 'number':
    case 'rating':
      return num(false);
    case 'phone':
      return v.replace(/\D/g, '').length < 10 ? 'Enter the full phone number, area code included.' : undefined;
    case 'state':
      return v.length > 30 ? 'Use the short form, e.g. OH.' : undefined;
    case 'email': {
      const l = parseLink(v);
      return l.type === 'mailto' && !isEmail(l.url) ? 'Enter a valid email address.' : undefined;
    }
    case 'website':
    case 'link': {
      const l = parseLink(v);
      if (l.type === 'external' && !isUrl(l.url)) return 'Web addresses start with https://';
      if (l.type === 'mailto' && !isEmail(l.url)) return 'Enter a valid email address.';
      if (l.type === 'tel' && l.url.replace(/\D/g, '').length < 10) return 'Enter the full phone number.';
      return undefined;
    }
    default:
      return undefined;
  }
}
