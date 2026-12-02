const VALID_UZ_OPERATOR_CODES = new Set([
  '20',
  '33',
  '50',
  '55',
  '71',
  '77',
  '88',
  '90',
  '91',
  '93',
  '94',
  '95',
  '97',
  '98',
  '99',
]);

/**
 * Форматирует сумму в узбекских сумах с разделением разрядов пробелами.
 * Пример: 1450000 -> "1 450 000 сум"
 */
export function formatUzs(amount: number): string {
  const safeValue = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safeValue < 0 ? '-' : '';
  const digits = Math.abs(safeValue)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${digits} сум`;
}

/**
 * Извлекает целочисленную сумму в сумах из пользовательского ввода.
 */
export function parseUzsInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  return digits ? Number.parseInt(digits, 10) : 0;
}

/**
 * Извлекает локальные 9 цифр узбекского номера (без префикса 998).
 */
export function extractUzLocalDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  if (digits.startsWith('998')) {
    return digits.slice(3, 12);
  }
  return digits.slice(0, 9);
}

/**
 * Приводит ввод к маске узбекского телефона: +998 (XX) XXX-XX-XX
 */
export function formatUzPhoneInput(raw: string): string {
  const local = extractUzLocalDigits(raw);
  if (local.length === 0) {
    return '+998 ';
  }
  const code = local.slice(0, 2);
  const part1 = local.slice(2, 5);
  const part2 = local.slice(5, 7);
  const part3 = local.slice(7, 9);

  if (local.length <= 2) {
    return `+998 (${code}`;
  }
  if (local.length <= 5) {
    return `+998 (${code}) ${part1}`;
  }
  if (local.length <= 7) {
    return `+998 (${code}) ${part1}-${part2}`;
  }
  return `+998 (${code}) ${part1}-${part2}-${part3}`;
}

/**
 * Проверяет корректность полного узбекского телефонного номера (+998 и 9 цифр с валидным кодом).
 */
export function isValidUzPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('998') ? digits.slice(3) : digits;
  if (local.length !== 9) {
    return false;
  }
  const operatorCode = local.slice(0, 2);
  return VALID_UZ_OPERATOR_CODES.has(operatorCode);
}

/**
 * Возвращает ссылку для tel: без пробелов и скобок.
 */
export function toTelHref(phone: string): string {
  const local = extractUzLocalDigits(phone);
  return `tel:+998${local}`;
}

/**
 * Нормализует текст вопроса для сопоставления с базой знаний админки.
 */
export function normalizeQuestionText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
