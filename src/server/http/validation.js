const { ApiError } = require('./errors');

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

function invalid(message = 'The request is invalid.') {
  return new ApiError({ code: 'invalid_request', message, status: 400 });
}

function uuid(value, field = 'identifier') {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw invalid(`A valid ${field} is required.`);
  }
  return value.toLowerCase();
}

function identifier(value, field = 'identifier') {
  if (typeof value !== 'string' || !IDENTIFIER_PATTERN.test(value)) {
    throw invalid(`A valid ${field} is required.`);
  }
  return value;
}

function boundedText(
  value,
  { field, maximum, optional = false, multiline = false }
) {
  if (value === undefined || value === null) {
    if (optional) return null;
    throw invalid(`${field} is required.`);
  }
  if (typeof value !== 'string') throw invalid(`${field} is invalid.`);
  const normalized = value.trim();
  if (
    !normalized ||
    normalized.length > maximum ||
    hasDisallowedControl(value, multiline)
  ) {
    throw invalid(`${field} is invalid.`);
  }
  return normalized;
}

function hasDisallowedControl(value, multiline) {
  for (const character of value) {
    const codePoint = character.codePointAt(0);
    if (codePoint === 0x7f) return true;
    if (codePoint < 0x20) {
      if (multiline && [0x09, 0x0a, 0x0d].includes(codePoint)) continue;
      return true;
    }
  }
  return false;
}

function optionalCaption(value) {
  if (value === undefined || value === null || value === '') return null;
  return boundedText(value, {
    field: 'caption',
    maximum: 280,
    multiline: true,
  });
}

function coordinate(value, field, minimum, maximum) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw invalid(`A valid ${field} is required.`);
  }
  return value;
}

function positiveInteger(value, field, maximum = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw invalid(`A valid ${field} is required.`);
  }
  return value;
}

function exactObject(value, { required = [], optional = [] } = {}) {
  const accepted = new Set([...required, ...optional]);
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !required.every((key) => Object.hasOwn(value, key)) ||
    Object.keys(value).some((key) => !accepted.has(key))
  ) {
    throw invalid();
  }
  return value;
}

function query(value) {
  if (Array.isArray(value)) value = value[0];
  return boundedText(value, { field: 'search query', maximum: 120 });
}

function handle(value) {
  if (Array.isArray(value)) value = value[0];
  if (typeof value !== 'string') throw invalid('A valid profile is required.');
  const normalized = value.trim().replace(/^@/, '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(normalized)) {
    throw invalid('A valid profile is required.');
  }
  return normalized;
}

module.exports = {
  UUID_PATTERN,
  boundedText,
  coordinate,
  exactObject,
  handle,
  identifier,
  invalid,
  optionalCaption,
  positiveInteger,
  query,
  uuid,
};
