
export const normalizeMobile = (mobile) => {
  if (!mobile) {
    return null;
  }

  // Remove spaces, +91 and other formatting characters.
  const cleaned = String(mobile).replace(/\D/g, "");

  // Support both 10-digit and 91-prefixed Indian numbers.
  const normalized = cleaned.startsWith("91") && cleaned.length === 12
    ? cleaned.slice(2)
    : cleaned;

  if (!/^[6-9]\d{9}$/.test(normalized)) {
    return null;
  }

  return normalized;
};

export const isValidIndianMobile = (mobile) => {
  return normalizeMobile(mobile) !== null;
};
