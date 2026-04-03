import nodemailer from "nodemailer";

let cachedTransporter;

const parseBoolean = (value = "") => String(value).trim().toLowerCase() === "true";

const formatFromAddress = ({ fromAddress, fromName }) => {
  if (!fromAddress) {
    return "";
  }

  if (fromAddress.includes("<") || !fromName) {
    return fromAddress;
  }

  return `"${fromName}" <${fromAddress}>`;
};

const getResendConfig = () => {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const fromAddress = (process.env.MAIL_FROM || "onboarding@resend.dev").trim();
  const fromName = (process.env.MAIL_FROM_NAME || "Nova Mart").trim();

  return {
    apiKey,
    fromAddress,
    fromName,
    formattedFrom: formatFromAddress({ fromAddress, fromName }),
  };
};

const getSmtpConfig = () => {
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
    formattedFrom: formatFromAddress({ fromAddress, fromName }),
  };
};

const isResendConfigured = (config) => Boolean(config.apiKey && config.formattedFrom);
const isSmtpConfigured = (config) => Boolean(config.host && config.port && config.user && config.pass && config.formattedFrom);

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

const sendWithResend = async ({ email, greetingName, otp, resendConfig }) => {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendConfig.apiKey}`,
      "Content-Type": "application/json",
      "User-Agent": "nova-mart/1.0",
    },
    body: JSON.stringify({
      from: resendConfig.formattedFrom,
      to: [email],
      subject: "Your Nova Mart email verification code",
      text: `Hello ${greetingName},\n\nYour Nova Mart email verification code is ${otp}. It expires in 10 minutes.\n\nIf you did not request this, please ignore this email.`,
      html: `<p>Hello ${greetingName},</p><p>Your Nova Mart email verification code is <strong style="font-size: 1.1rem; letter-spacing: 0.18rem;">${otp}</strong>.</p><p>This code expires in <strong>10 minutes</strong>.</p><p>If you did not request this, you can ignore this email.</p>`,
    }),
  });

  const responseBody = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail = responseBody?.message || responseBody?.name || JSON.stringify(responseBody) || `status ${response.status}`;
    throw new Error(`Resend send failed: ${detail}`);
  }

  return {
    delivery: "email",
    message: "Verification code sent to your email. Please check inbox and spam.",
  };
};

const sendWithSmtp = async ({ email, greetingName, otp, smtpConfig }) => {
  const transporter = getTransporter(smtpConfig);

  await transporter.sendMail({
    from: smtpConfig.formattedFrom,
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

const sendRegistrationOtpEmail = async ({ email, name, otp }) => {
  const greetingName = name || "there";
  const resendConfig = getResendConfig();
  const smtpConfig = getSmtpConfig();

  if (isResendConfigured(resendConfig)) {
    return sendWithResend({ email, greetingName, otp, resendConfig });
  }

  if (isSmtpConfigured(smtpConfig)) {
    return sendWithSmtp({ email, greetingName, otp, smtpConfig });
  }

  if (process.env.NODE_ENV !== "production") {
    console.log(`[DEV OTP] Registration code for ${email}: ${otp}`);
    return {
      delivery: "log",
      message: "Verification code generated. Check backend logs because email delivery is not configured yet.",
    };
  }

  throw new Error("Email verification is not configured. Set RESEND_API_KEY and MAIL_FROM, or configure SMTP for non-free environments.");
};

export { sendRegistrationOtpEmail };
