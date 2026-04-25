import jwt from "jsonwebtoken";
import User from "../models/User.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PERSON_NAME_PATTERN = /^[A-Za-z][A-Za-z\s.'-]{1,59}$/;
const PHONE_NUMBER_PATTERN = /^\+?[1-9]\d{9,14}$/;
const ADDRESS_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s,./'#-]{4,119}$/;
const PLACE_PATTERN = /^[A-Za-z][A-Za-z\s.'-]{1,49}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s-]{3,9}$/;
const VEHICLE_NUMBER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s-]{3,19}$/;
const getJwtSecret = () => process.env.JWT_SECRET || "dev_jwt_secret_change_me";
const normalizeEmail = (email = "") => email.trim().toLowerCase();
const normalizeName = (name = "") => name.trim().replace(/\s+/g, " ");
const normalizePhoneNumber = (value = "") => value.trim().replace(/[\s()-]/g, "");
const normalizeAddress = (value = "") => value.trim().replace(/\s+/g, " ");
const normalizeVehicleNumber = (value = "") => value.trim().toUpperCase().replace(/\s+/g, " ");

const generateToken = (id) => jwt.sign({ id }, getJwtSecret(), { expiresIn: "7d" });

const buildAuthResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phoneNumber: user.phoneNumber || "",
  role: user.role,
  deliveryProfile: user.deliveryProfile || null,
  token: generateToken(user._id),
});

const getRegistrationPayload = (body = {}) => ({
  name: normalizeName(body.name),
  email: normalizeEmail(body.email),
  phoneNumber: normalizePhoneNumber(body.phoneNumber),
  password: String(body.password || ""),
});

const validateRegistrationPayload = ({ name, email, phoneNumber, password }) => {
  if (!name || !email || !phoneNumber || !password) {
    return "Please provide name, email, phone number and password";
  }

  if (!PERSON_NAME_PATTERN.test(name)) {
    return "Please enter a valid full name";
  }

  if (!EMAIL_PATTERN.test(email)) {
    return "Please enter a valid email address";
  }

  if (!PHONE_NUMBER_PATTERN.test(phoneNumber)) {
    return "Please enter a valid phone number";
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters";
  }

  return "";
};

const getDeliveryPartnerPayload = (body = {}) => ({
  name: normalizeName(body.name),
  email: normalizeEmail(body.email),
  phoneNumber: normalizePhoneNumber(body.phoneNumber),
  password: String(body.password || ""),
  addressLine: normalizeAddress(body.addressLine),
  city: normalizeName(body.city),
  postalCode: normalizeAddress(body.postalCode),
  vehicleNumber: normalizeVehicleNumber(body.vehicleNumber),
});

const validateDeliveryPartnerPayload = ({ name, email, phoneNumber, password, addressLine, city, postalCode, vehicleNumber }) => {
  if (!name || !email || !phoneNumber || !password || !addressLine || !city || !postalCode || !vehicleNumber) {
    return "Please provide name, email, phone number, password, address, city, PIN code and vehicle number";
  }

  if (!PERSON_NAME_PATTERN.test(name)) {
    return "Please enter a valid full name";
  }

  if (!EMAIL_PATTERN.test(email)) {
    return "Please enter a valid email address";
  }

  if (!PHONE_NUMBER_PATTERN.test(phoneNumber)) {
    return "Please enter a valid phone number";
  }

  if (!ADDRESS_PATTERN.test(addressLine)) {
    return "Please enter a valid address";
  }

  if (!PLACE_PATTERN.test(city)) {
    return "Please enter a valid city";
  }

  if (!POSTAL_CODE_PATTERN.test(postalCode)) {
    return "Please enter a valid PIN / postal code";
  }

  if (!VEHICLE_NUMBER_PATTERN.test(vehicleNumber)) {
    return "Please enter a valid vehicle number";
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters";
  }

  return "";
};

const findExistingUserConflictMessage = async ({ email, phoneNumber }) => {
  const existingUser = await User.findOne({
    $or: [{ email }, { phoneNumber }],
  });

  if (!existingUser) {
    return "";
  }

  if (existingUser.email === email) {
    return "An account with this email already exists";
  }

  return "An account with this phone number already exists";
};

const registerUser = async (req, res) => {
  const registration = getRegistrationPayload(req.body);
  const validationMessage = validateRegistrationPayload(registration);

  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const userConflictMessage = await findExistingUserConflictMessage(registration);
  if (userConflictMessage) {
    return res.status(400).json({ message: userConflictMessage });
  }

  const user = await User.create({
    name: registration.name,
    email: registration.email,
    phoneNumber: registration.phoneNumber,
    password: registration.password,
  });

  return res.status(201).json(buildAuthResponse(user));
};

const loginUser = async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password) {
    return res.status(400).json({ message: "Please provide email and password" });
  }

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return res.status(400).json({ message: "Please enter a valid email address" });
  }

  const user = await User.findOne({ email: normalizedEmail });

  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (user.role === "delivery_partner") {
    return res.status(403).json({ message: "Delivery partners should sign in from the delivery app." });
  }

  return res.status(200).json(buildAuthResponse(user));
};

const loginAdminUser = async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password) {
    return res.status(400).json({ message: "Please provide email and password" });
  }

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return res.status(400).json({ message: "Please enter a valid email address" });
  }

  const user = await User.findOne({ email: normalizedEmail });

  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (user.role !== "admin") {
    return res.status(403).json({ message: "This account does not have admin access" });
  }

  return res.status(200).json(buildAuthResponse(user));
};

const registerDeliveryPartner = async (req, res) => {
  const payload = getDeliveryPartnerPayload(req.body);
  const validationMessage = validateDeliveryPartnerPayload(payload);

  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const conflictMessage = await findExistingUserConflictMessage(payload);
  if (conflictMessage) {
    return res.status(400).json({ message: conflictMessage });
  }

  const deliveryPartner = await User.create({
    name: payload.name,
    email: payload.email,
    phoneNumber: payload.phoneNumber,
    password: payload.password,
    role: "delivery_partner",
    deliveryProfile: {
      approvalStatus: "pending",
      addressLine: payload.addressLine,
      city: payload.city,
      postalCode: payload.postalCode,
      vehicleNumber: payload.vehicleNumber,
      reviewedAt: null,
    },
  });

  return res.status(201).json(buildAuthResponse(deliveryPartner));
};

const loginDeliveryPartner = async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password) {
    return res.status(400).json({ message: "Please provide email and password" });
  }

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return res.status(400).json({ message: "Please enter a valid email address" });
  }

  const user = await User.findOne({ email: normalizedEmail });

  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (user.role !== "delivery_partner") {
    return res.status(403).json({ message: "This account is not registered as a delivery partner" });
  }

  return res.status(200).json(buildAuthResponse(user));
};

const getProfile = async (req, res) => res.status(200).json(req.user);

export {
  getProfile,
  loginAdminUser,
  loginDeliveryPartner,
  loginUser,
  registerDeliveryPartner,
  registerUser,
};
