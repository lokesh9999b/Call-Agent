import dotenv from 'dotenv';

dotenv.config();

const bool = (value, fallback = false) => {
  if (value === undefined || value === '') return fallback;
  return ['true', '1', 'yes'].includes(String(value).toLowerCase());
};

export const config = {
  port: Number(process.env.PORT || 10000),
  publicBaseUrl: process.env.PUBLIC_BASE_URL || '',
  ownerName: process.env.ASSISTANT_OWNER_NAME || 'Lokesh',
  intro:
    process.env.ASSISTANT_INTRO ||
    'Hi, Lokesh is currently busy. I can take a message.',
  twilioVoice: process.env.TWILIO_VOICE || 'alice',
  twilioLanguage: process.env.TWILIO_LANGUAGE || 'en-IN',
  timezone: process.env.TIMEZONE || 'Asia/Kolkata',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  notificationChannels: (process.env.NOTIFICATION_CHANNELS || 'email')
    .split(',')
    .map((channel) => channel.trim().toLowerCase())
    .filter(Boolean),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: bool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || process.env.SMTP_USER || '',
    to: process.env.EMAIL_TO || ''
  },
  callMeBot: {
    phone: process.env.CALLMEBOT_PHONE || '',
    apiKey: process.env.CALLMEBOT_API_KEY || ''
  }
};
