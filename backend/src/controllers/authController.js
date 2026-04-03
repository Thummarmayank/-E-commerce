import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import PendingRegistration from "../models/PendingRegistration.js";
import User from "../models/User.js";
import { sendRegistrationOtpEmail } from "../utils/sendRegistrationOtpEmail.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PERSON_NAME_PATTERN = /^[A-Za-z][A-Za-z\s.'-]{1,59}$/;
const PHONE_NUMBER_PATTERN = /^\+?[1-9]\d{9,14}$/;
const OTP_PATTERN = /^\d{6}$/;
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const getJwtSecret = () => process.env.JWT_SECRET || "dev_jwt_secret_change_me";
const normalizeEmail = (email = "") => email.trim().toLowerCase();
const normalizeName = (name = "") => name.trim().replace(/\s+/g, " ");
const normalizePhoneNumber = (value = "") => value.trim().replace(/[\s()-]/g, "");
const normalizeOtp = (value = "") => String(value).trim();

const generateToken = (id) => jwt.sign({ id }, getJwtSecret(), { expiresIn: "7d" });

const buildAuthResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phoneNumber: user.phoneNumber || "",
  role: user.role,
  token: generateToken(user._id),
});

const getRegistrationPayload = (body = {}) => ({
  name: normalizeName(body.name),
  email: normalizeEmail(body.email),
  phoneNumber: normalizePhoneNumber(body.phoneNumber),
  password: String(body.password || ""),
  otp: normalizeOtp(body.otp),
});

const validateRegistrationPayload = ({ name, email, phoneNumber, password, otp }, { requireOtp = false } = {}) => {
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

  if (requireOtp && !OTP_PATTERN.test(otp)) {
    return "Please enter the 6-digit verification code sent to your email";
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

const requestRegistrationOtp = async (req, res) => {
  const registration = getRegistrationPayload(req.body);
  const validationMessage = validateRegistrationPayload(registration);

  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const userConflictMessage = await findExistingUserConflictMessage(registration);
  if (userConflictMessage) {
    return res.status(400).json({ message: userConflictMessage });
  }

  const pendingWithPhone = await PendingRegistration.findOne({ phoneNumber: registration.phoneNumber });
  if (pendingWithPhone && pendingWithPhone.email !== registration.email) {
    return res.status(400).json({ message: "This phone number is already being used for another pending registration" });
  }

  const existingPending = await PendingRegistration.findOne({ email: registration.email });
  if (existingPending) {
    const millisecondsSinceLastSend = Date.now() - existingPending.lastSentAt.getTime();
    if (millisecondsSinceLastSend < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.max(1, Math.ceil((OTP_RESEND_COOLDOWN_MS - millisecondsSinceLastSend) / 1000));
      return res.status(429).json({ message: `Please wait ${waitSeconds} seconds before requesting another verification code` });
    }
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const otpHash = await bcrypt.hash(otp, 10);
  const sendResult = await sendRegistrationOtpEmail({
    email: registration.email,
    name: registration.name,
    otp,
  });

  const pendingRegistration = existingPending || new PendingRegistration({ email: registration.email, phoneNumber: registration.phoneNumber });
  pendingRegistration.name = registration.name;
  pendingRegistration.email = registration.email;
  pendingRegistration.phoneNumber = registration.phoneNumber;
  pendingRegistration.otpHash = otpHash;
  pendingRegistration.lastSentAt = new Date();
  pendingRegistration.expiresAt = new Date(Date.now() + OTP_TTL_MS);
  pendingRegistration.attemptCount = 0;
  await pendingRegistration.save();

  return res.status(200).json({
    message: sendResult.message,
    expiresInMinutes: Math.round(OTP_TTL_MS / 60000),
  });
};

const registerUser = async (req, res) => {
  const registration = getRegistrationPayload(req.body);
  const validationMessage = validateRegistrationPayload(registration, { requireOtp: true });

  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const userConflictMessage = await findExistingUserConflictMessage(registration);
  if (userConflictMessage) {
    return res.status(400).json({ message: userConflictMessage });
  }

  const pendingRegistration = await PendingRegistration.findOne({ email: registration.email });
  if (!pendingRegistration) {
    return res.status(400).json({ message: "Request a new verification code before creating your account" });
  }

  if (pendingRegistration.phoneNumber !== registration.phoneNumber || pendingRegistration.name !== registration.name) {
    return res.status(400).json({ message: "Your registration details changed. Request a fresh verification code and try again" });
  }

  if (pendingRegistration.expiresAt.getTime() < Date.now()) {
    await pendingRegistration.deleteOne();
    return res.status(400).json({ message: "This verification code has expired. Request a new one" });
  }

  if (pendingRegistration.attemptCount >= MAX_OTP_ATTEMPTS) {
    await pendingRegistration.deleteOne();
    return res.status(400).json({ message: "Too many invalid verification code attempts. Request a new one" });
  }

  const isOtpValid = await bcrypt.compare(registration.otp, pendingRegistration.otpHash);
  if (!isOtpValid) {
    pendingRegistration.attemptCount += 1;

    if (pendingRegistration.attemptCount >= MAX_OTP_ATTEMPTS) {
      await pendingRegistration.deleteOne();
      return res.status(400).json({ message: "Too many invalid verification code attempts. Request a new one" });
    }

    await pendingRegistration.save();
    return res.status(400).json({ message: "Invalid verification code. Please try again" });
  }

  const user = await User.create({
    name: registration.name,
    email: registration.email,
    phoneNumber: registration.phoneNumber,
    password: registration.password,
  });

  await pendingRegistration.deleteOne();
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

const getProfile = async (req, res) => res.status(200).json(req.user);

export { requestRegistrationOtp, registerUser, loginUser, loginAdminUser, getProfile };
