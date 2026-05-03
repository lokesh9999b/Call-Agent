import nodemailer from 'nodemailer';
import { config } from './config.js';

const hasEmailConfig = () =>
  config.smtp.host &&
  config.smtp.user &&
  config.smtp.pass &&
  config.smtp.from &&
  config.smtp.to;

const hasWhatsAppConfig = () =>
  config.callMeBot.phone && config.callMeBot.apiKey;

async function sendEmail(subject, message) {
  if (!hasEmailConfig()) {
    console.warn('Email notification skipped: SMTP config is incomplete.');
    return { skipped: true, channel: 'email' };
  }

  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass
    }
  });

  await transporter.sendMail({
    from: config.smtp.from,
    to: config.smtp.to,
    subject,
    text: message
  });

  return { sent: true, channel: 'email' };
}

async function sendWhatsApp(message) {
  if (!hasWhatsAppConfig()) {
    console.warn('WhatsApp notification skipped: CallMeBot config is incomplete.');
    return { skipped: true, channel: 'whatsapp' };
  }

  const params = new URLSearchParams({
    phone: config.callMeBot.phone,
    text: message,
    apikey: config.callMeBot.apiKey
  });

  const response = await fetch(`https://api.callmebot.com/whatsapp.php?${params}`);
  if (!response.ok) {
    throw new Error(`CallMeBot request failed with status ${response.status}`);
  }

  return { sent: true, channel: 'whatsapp' };
}

export async function sendNotifications(subject, message) {
  const tasks = [];

  if (config.notificationChannels.includes('email')) {
    tasks.push(sendEmail(subject, message));
  }

  if (config.notificationChannels.includes('whatsapp')) {
    tasks.push(sendWhatsApp(message));
  }

  if (tasks.length === 0) {
    console.warn('Notification skipped: no notification channels enabled.');
    return [{ skipped: true, channel: 'none' }];
  }

  const results = await Promise.allSettled(tasks);

  return results.map((result) =>
    result.status === 'fulfilled'
      ? result.value
      : { error: result.reason?.message || 'Unknown notification error' }
  );
}
