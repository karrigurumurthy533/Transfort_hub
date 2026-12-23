const SECRET_KEY = /password|passwd|otp|token|authorization|cookie|secret|api[_-]?key|account[_-]?number|phone|mobile|email|address|signature|refresh|credential|full[_-]?name|date[_-]?of[_-]?birth|\bdob\b|aadhaar|pan[_-]?number|ifsc|upi[_-]?id|document[_-]?number/i;
const SECRET_TEXT = /(bearer\s+)[a-z0-9._~+/=-]+/gi;

function sanitizeValue(value, key = '', depth = 0) {
  if (SECRET_KEY.test(key)) return '[REDACTED]';
  if (depth > 6) return '[TRUNCATED]';
  if (typeof value === 'string') return value
    .replace(SECRET_TEXT, '$1[REDACTED]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL_REDACTED]')
    .replace(/\b(?:\+?\d[\d\s().-]{7,}\d)\b/g, '[PHONE_REDACTED]')
    .replace(/\b(otp|password|refresh[_ -]?token|api[_ -]?key)\s*[:=]\s*\S+/gi, '$1=[REDACTED]')
    .replace(/\b(full[_ -]?name|date[_ -]?of[_ -]?birth|dob)\s*[:=]\s*[^,;\n]+/gi, '$1=[REDACTED]')
    .slice(0, 4000);
  if (value === null || typeof value === 'boolean' || typeof value === 'number') return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.slice(0, 100).map((item) => sanitizeValue(item, '', depth + 1));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).slice(0, 200).map(([childKey, childValue]) => [childKey, sanitizeValue(childValue, childKey, depth + 1)]));
  }
  return value === undefined ? null : String(value).slice(0, 4000);
}

export function sanitizeLogData(value) {
  if (value && typeof value === 'object' && (value._bsontype || value.constructor?.name === 'ObjectId')) return String(value);
  return sanitizeValue(value);
}

export function sanitizeRequestPath(path = '') {
  const cleanPath = String(path).split('?')[0];
  return cleanPath.replace(/[0-9]{7,}/g, '[REDACTED]');
}
