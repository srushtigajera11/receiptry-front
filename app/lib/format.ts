// Display formatting. Amounts arrive as integer minor units (spec §7) and
// timestamps as UTC ISO strings.

const LOCALE = "en-IN";
// TODO: replace with the user's configured timezone once settings exist
const TIME_ZONE = "Asia/Kolkata";

export function formatMoney(minor: number | null | undefined, currency: string | null | undefined) {
  if (minor == null || !currency) return null;
  try {
    const formatter = new Intl.NumberFormat(LOCALE, { style: "currency", currency });
    const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
    return formatter.format(minor / 10 ** digits);
  } catch {
    // Unknown currency code: show the raw value rather than crash the page
    return `${currency} ${(minor / 100).toFixed(2)}`;
  }
}

// Issue dates are calendar dates (no time), stored as midnight UTC: format in
// UTC so they never shift by a day.
export function formatDate(iso: string | null | undefined) {
  if (!iso) return null;
  return new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(iso),
  );
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date(iso));
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Plain-language explanations for the API's failure codes.
const FAILURE_MESSAGES: Record<string, string> = {
  FILE_NOT_FOUND: "The original file couldn't be found in storage.",
  DOCUMENT_UNREADABLE: "The document couldn't be read. It may be blurry, password-protected or not an invoice.",
  EXTRACTION_TIMEOUT: "Reading the document took too long.",
  NO_TEXT_FOUND: "No text could be found. Upload a sharper photo or a PDF, or enter the details by hand.",
  OCR_TIMEOUT: "Reading the image took too long. Try a smaller or sharper photo.",
  OCR_FAILED: "The text recognition engine failed. Retry in a moment.",
  UNSUPPORTED_FILE_TYPE: "This file type can't be read. Upload a PDF, JPG or PNG.",
  MOCK_EXTRACTION_FAILURE: "Test failure triggered by the file name (\"force-failure\").",
  EXTRACTION_ERROR: "Something went wrong while reading the document.",
};

export function failureMessage(code: string) {
  return FAILURE_MESSAGES[code] ?? "Processing failed.";
}
