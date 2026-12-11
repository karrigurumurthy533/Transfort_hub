const IFSC_LENGTH = 11;

export function normalizeIfscInput(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, IFSC_LENGTH);
}

export function validateIfsc(value: string): string | null {
  const code = value.trim().replace(/\s+/g, '').toUpperCase();
  if (!code) return 'IFSC code is required.';
  if (code.length !== IFSC_LENGTH) return 'IFSC code must contain exactly 11 characters.';
  if (!/^[A-Z]{4}/.test(code)) return 'The first 4 characters must be bank letters (A–Z).';
  if (code[4] !== '0') return 'The 5th character of an IFSC code must be 0.';
  if (!/^[A-Z0-9]{6}$/.test(code.slice(5))) return 'The last 6 characters must be letters or numbers.';
  return null;
}
