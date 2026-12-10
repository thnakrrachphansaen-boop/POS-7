/**
 * Standard Thai PromptPay EMVCo QR Payload Generator (CRC-16/CCITT-FALSE)
 */

function formatTag(id: string, value: string): string {
  const length = value.length.toString().padStart(2, '0');
  return `${id}${length}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function sanitizePromptPayId(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

export function validatePromptPayId(raw: string): {
  valid: boolean;
  type: 'mobile' | 'tax' | 'ewallet' | 'invalid';
  message?: string;
} {
  const digits = sanitizePromptPayId(raw);
  if (digits.length === 10 && digits.startsWith('0')) {
    return {valid: true, type: 'mobile'};
  }
  if (digits.length === 13) {
    return {valid: true, type: 'tax'};
  }
  if (digits.length === 15) {
    return {valid: true, type: 'ewallet'};
  }
  return {
    valid: false,
    type: 'invalid',
    message: 'กรุณากรอกเบอร์มือถือ 10 หลัก หรือเลขบัตร/ผู้เสียภาษี 13 หลัก',
  };
}

export function formatPromptPayDisplay(raw: string): string {
  const digits = sanitizePromptPayId(raw);
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 13) {
    return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10, 12)}-${digits.slice(12)}`;
  }
  return digits || '-';
}

/**
 * Masks partial PromptPay number for customer display & privacy protection.
 * e.g. 081-xxx-5678 or 1-xxxx-xxxxx-12-3
 */
export function formatPromptPayMasked(raw: string): string {
  const digits = sanitizePromptPayId(raw);
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-xxx-${digits.slice(6)}`;
  }
  if (digits.length === 13) {
    return `${digits.slice(0, 1)}-xxxx-xxxxx-${digits.slice(10, 12)}-${digits.slice(12)}`;
  }
  if (digits.length === 15) {
    return `${digits.slice(0, 4)}-xxxx-xxx-${digits.slice(11)}`;
  }
  if (digits.length > 4) {
    return `${digits.slice(0, 2)}***${digits.slice(-2)}`;
  }
  return digits || '-';
}

export function generatePromptPayPayload(rawTarget: string, amount?: number): string {
  const target = sanitizePromptPayId(rawTarget);
  if (!target) {
    return '';
  }

  let targetSubTag: string;
  if (target.length === 15) {
    // e-Wallet ID
    targetSubTag = formatTag('03', target);
  } else if (target.length === 13) {
    // National ID / Tax ID
    targetSubTag = formatTag('02', target);
  } else {
    // Mobile number (10 digits starting with 0 -> 0066 + 9 digits)
    const normalized = target.startsWith('0') ? `0066${target.slice(1)}` : target;
    targetSubTag = formatTag('01', normalized);
  }

  const merchantAccountInfo = formatTag('00', 'A000000677010111') + targetSubTag;

  const segments: string[] = [
    formatTag('00', '01'), // Payload Format Indicator
    formatTag('01', amount && amount > 0 ? '12' : '11'), // 12 = Dynamic (with amount), 11 = Static
    formatTag('29', merchantAccountInfo), // PromptPay Merchant Info
    formatTag('58', 'TH'), // Country Code
    formatTag('53', '764'), // Currency THB (ISO 4217)
  ];

  if (amount !== undefined && amount > 0) {
    const formattedAmount = amount.toFixed(2);
    segments.push(formatTag('54', formattedAmount));
  }

  const rawPayload = segments.join('') + '6304';
  const checksum = crc16Ccitt(rawPayload);
  return `${rawPayload}${checksum}`;
}
