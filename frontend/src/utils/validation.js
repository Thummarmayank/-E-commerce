const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PERSON_NAME_PATTERN = /^[A-Za-z][A-Za-z\s.'-]{1,59}$/;
const PLACE_PATTERN = /^[A-Za-z][A-Za-z\s.'-]{1,49}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s-]{3,9}$/;
const PHONE_NUMBER_PATTERN = /^\+?[1-9]\d{9,14}$/;
const ADDRESS_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s,./'#-]{4,119}$/;
const VEHICLE_NUMBER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s-]{3,19}$/;

const normalizeText = (value = "") => value.trim().replace(/\s+/g, " ");
const normalizeEmail = (value = "") => value.trim().toLowerCase();
const normalizePhoneNumber = (value = "") => value.trim().replace(/[\s()-]/g, "");
const normalizeVehicleNumber = (value = "") => value.trim().toUpperCase().replace(/\s+/g, " ");
const normalizeUrl = (value = "") => value.trim();

const isValidAddress = (value = "") => ADDRESS_PATTERN.test(normalizeText(value));
const isValidEmail = (value = "") => EMAIL_PATTERN.test(normalizeEmail(value));
const isValidFullName = (value = "") => PERSON_NAME_PATTERN.test(normalizeText(value));
const isValidPlace = (value = "") => PLACE_PATTERN.test(normalizeText(value));
const isValidPostalCode = (value = "") => POSTAL_CODE_PATTERN.test(normalizeText(value));
const isValidPhoneNumber = (value = "") => PHONE_NUMBER_PATTERN.test(normalizePhoneNumber(value));
const isValidVehicleNumber = (value = "") => VEHICLE_NUMBER_PATTERN.test(normalizeVehicleNumber(value));
const isValidHttpUrl = (value = "") => {
  const normalized = normalizeUrl(value);
  if (!normalized) {
    return true;
  }

  try {
    const parsed = new URL(normalized);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch (_error) {
    return false;
  }
};

export {
  isValidAddress,
  isValidEmail,
  isValidFullName,
  isValidHttpUrl,
  isValidPhoneNumber,
  isValidPlace,
  isValidPostalCode,
  isValidVehicleNumber,
  normalizeEmail,
  normalizePhoneNumber,
  normalizeText,
  normalizeUrl,
  normalizeVehicleNumber,
};
