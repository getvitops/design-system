/**
 * Hashing and phone formatting shared by the server-side ad uploaders (Google Data Manager, Meta
 * Conversions API). Web Crypto only, so it is Worker-safe.
 */
export const digitsOnly = (v: string): string => v.replace(/\D/g, '');

/**
 * E.164 (`+<country><number>`). A number with a leading `+` keeps its own country; ten digits, or eleven
 * starting with the calling code, take `defaultCallingCode`. Anything else is not guessed at: `undefined`.
 */
export function toE164(raw: string, defaultCallingCode = '1'): string | undefined {
  const trimmed = raw.trim();
  const digits = digitsOnly(trimmed);
  if (trimmed.startsWith('+'))
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : undefined;
  if (defaultCallingCode === '1') {
    if (digits.length === 10) return `+1${digits}`;
    if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
    return undefined;
  }
  if (digits.startsWith(defaultCallingCode) && digits.length > defaultCallingCode.length + 6) {
    return `+${digits}`;
  }
  return undefined;
}

/** SHA-256, lowercase hex: the encoding the request declares (`encoding: "HEX"`). */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
