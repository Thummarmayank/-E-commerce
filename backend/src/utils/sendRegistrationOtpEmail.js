import nodemailer from "nodemailer";

let cachedTransporter;

const parseBoolean = (value = "") => String(value).trim().toLowerCase() === "true";

const getMailConfig = () => {
  const host = (process.env.SMTP_HOST || "").trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").trim();
  const secure = parseBoolean(process.env.SMTP_SECURE);
  const fromAddress = (process.env.MAIL_FROM || user).trim();
  const fromName = (process.env.MAIL_FROM_NAME || "Nova Mart").trim();

  return {
    host,
    port,
    secure,
    user,
    pass,
    fromAddress,
    fromName,
  };
};

const isMailConfigured = (config) => Boolean(config.host && config.port && config.user && config.pass && config.fromAddress);

const getTransporter = (config) => {
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });
  }

  return cachedTransporter;
};

const sendRegistrationOtpEmail = async ({ email, name, otp }) => {
  const config = getMailConfig();

  if (!isMailConfigured(config)) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[DEV OTP] Registration code for ${email}: ${otp}`);
      return {
        delivery: "log",
        message: "Verification code generated. Check backend logs because SMTP is not configured yet.",
      };
    }

    throw new Error("Email verification is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM.");
  }

  const transporter = getTransporter(config);
  const greetingName = name || "there";

  await transporter.sendMail({
    from: `"${config.fromName}" <${config.fromAddress}>`,
    to: email,
    subject: "Your Nova Mart email verification code",
    text: `Hello ${greetingName},\n\nYour Nova Mart email verification code is ${otp}. It expires in 10 minutes.\n\nIf you did not request this, please ignore this email.`,
    html: `<p>Hello ${greetingName},</p><p>Your Nova Mart email verification code is <strong style="font-size: 1.1rem; letter-spacing: 0.18rem;">${otp}</strong>.</p><p>This code expires in <strong>10 minutes</strong>.</p><p>If you did not request this, you can ignore this email.</p>`,
  });

  return {
    delivery: "email",
    message: "Verification code sent to your email. Please check inbox and spam.",
  };
};

export { sendRegistrationOtpEmail };
