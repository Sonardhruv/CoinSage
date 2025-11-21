/**
 * Format number according to Indian numbering system (lakhs/crores)
 * Groups: First 3 digits from right, then every 2 digits
 * Example: 1,00,000 (one lakh), 10,00,000 (ten lakhs), 1,00,00,000 (one crore)
 */
export const formatIndianCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Format number without currency symbol but with Indian numbering system
 */
export const formatIndianNumber = (amount: number, decimals: number = 2): string => {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
};

/**
 * Parse a formatted string (with commas) back to a number
 * Removes all commas and converts to number
 */
export const parseIndianNumber = (value: string): number => {
  if (!value || value.trim() === '') return 0;
  // Remove all commas and whitespace, then parse
  const cleaned = value.replace(/,/g, '').trim();
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

/**
 * Format number input value with Indian commas for display
 * Handles both integer and decimal values
 */
export const formatIndianInput = (value: string | number, allowDecimals: boolean = true): string => {
  if (!value && value !== 0) return '';
  
  // Convert to string and remove existing commas
  let str = String(value).replace(/,/g, '');
  
  // If empty, return empty
  if (str === '' || str === '.') return str;
  
  // Split into integer and decimal parts
  const parts = str.split('.');
  const integerPart = parts[0] || '';
  const decimalPart = allowDecimals && parts[1] !== undefined ? '.' + parts[1] : '';
  
  // Format integer part with Indian numbering
  if (integerPart === '') return decimalPart;
  
  const num = parseInt(integerPart, 10);
  if (isNaN(num)) return str; // Return original if not a valid number
  
  // Format with Indian numbering system
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
  
  return formatted + decimalPart;
};

/**
 * Handle input change for currency fields
 * Formats the input with commas as user types
 */
export const handleCurrencyInputChange = (
  value: string,
  setValue: (value: string) => void
): void => {
  // Remove all non-digit and non-decimal characters except the decimal point
  let cleaned = value.replace(/[^\d.]/g, '');
  
  // Ensure only one decimal point
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    cleaned = parts[0] + '.' + parts.slice(1).join('');
  }
  
  // Limit decimal places to 2
  if (parts.length === 2 && parts[1].length > 2) {
    cleaned = parts[0] + '.' + parts[1].substring(0, 2);
  }
  
  // Format with commas
  const formatted = formatIndianInput(cleaned);
  setValue(formatted);
};

/**
 * Handle input change for integer-only fields (like annual income)
 * Formats the input with commas as user types (no decimals)
 */
export const handleIntegerInputChange = (
  value: string,
  setValue: (value: string) => void
): void => {
  // Remove all non-digit characters
  const cleaned = value.replace(/[^\d]/g, '');
  
  // Format with commas (no decimals)
  const formatted = formatIndianInput(cleaned, false);
  setValue(formatted);
};

