export const formatTimeDisplay = (timeStr?: string): string => {
  if (!timeStr) return 'Unscheduled Time';
  const parts = timeStr.trim().split(':');
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1] || '00';
  if (isNaN(hours)) return timeStr;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${minutes} ${ampm}`;
};

export const formatDayOfWeek = (dateStr?: string): string => {
  if (!dateStr || dateStr === 'N/A') return 'N/A';
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return dt.toLocaleDateString('en-US', { weekday: 'long' });
  }
  const dt = new Date(dateStr);
  return isNaN(dt.getTime()) ? 'N/A' : dt.toLocaleDateString('en-US', { weekday: 'long' });
};

export interface WhatsAppFormatResult {
  valid: boolean;
  url: string | null;
  formattedDigits: string;
  error?: string;
}

/**
 * Formats a dynamic student phone number into a WhatsApp Click-to-Chat URL:
 * https://wa.me/COUNTRYCODEPHONENUMBER
 * - Strips spaces, hyphens, brackets, and non-digit symbols
 * - Prepends country code 91 for 10-digit Indian numbers (or leading-0 11-digit numbers)
 * - Prevents duplicate 91 country codes
 * - Returns valid: false if missing or invalid
 */
export const formatWhatsAppLink = (phone?: string | null): WhatsAppFormatResult => {
  if (!phone || !phone.trim()) {
    return {
      valid: false,
      url: null,
      formattedDigits: '',
      error: 'Phone number is missing',
    };
  }

  const trimmed = phone.trim();
  // Reject values containing letters (e.g. "N/A", "none")
  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      valid: false,
      url: null,
      formattedDigits: '',
      error: 'Invalid phone number format',
    };
  }

  let digits = trimmed.replace(/\D/g, '');

  // Strip international 00 prefix if entered (e.g. 00919876543210 -> 919876543210)
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Normalize Indian national trunk prefix 0 (e.g. 09876543210 -> 9876543210)
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  // If 10 digits without country code, prepend India country code 91
  if (digits.length === 10) {
    digits = `91${digits}`;
  }

  // Guard against duplicate 91 prefix like 91919876543210 (14 digits starting with 9191)
  if (digits.length === 14 && digits.startsWith('9191')) {
    digits = digits.slice(2);
  }

  // Validate E.164 digit length bounds (10 to 15 digits, and >= 11 with country code)
  if (digits.length < 11 || digits.length > 15 || /^0+$/.test(digits)) {
    return {
      valid: false,
      url: null,
      formattedDigits: digits,
      error: 'Invalid phone number — WhatsApp chat unavailable',
    };
  }

  return {
    valid: true,
    url: `https://wa.me/${digits}`,
    formattedDigits: digits,
  };
};
