import express from 'express';
import { config } from './config.js';
import { sessionStore } from './sessionStore.js';
import {
  advanceConversation,
  buildSummary,
  formatSummary
} from './conversation.js';
import { gatherResponse, hangupResponse } from './twiml.js';
import { sendNotifications } from './notifications.js';

export const app = express();

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const twimlOptions = () => ({
  action: '/voice',
  voice: config.twilioVoice,
  language: config.twilioLanguage
});

async function notifyCompletedSession(session) {
  const summary = buildSummary(session);
  const isUrgent =
    summary.urgency === 'urgent' && session.escalationPermission === true;
  const subject = isUrgent
    ? `Urgent call alert from ${summary.name}`
    : `Missed call summary from ${summary.name}`;

  return sendNotifications(subject, formatSummary(summary, isUrgent));
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'ai-call-assistant', owner: config.ownerName });
});

app.post('/voice', async (req, res, next) => {
  try {
    const callSid = req.body.CallSid;
    if (!callSid) {
      res.status(400).type('text/plain').send('Missing CallSid');
      return;
    }

    const speech = req.body.SpeechResult || '';
    const session = sessionStore.getOrCreate(callSid);
    const result = await advanceConversation(session, speech);

    const shouldSendUrgentAlert =
      session.urgency === 'urgent' &&
      session.escalationPermission === true &&
      !session.urgentAlertSent;

    if (shouldSendUrgentAlert) {
      session.urgentAlertSent = true;
      const summary = buildSummary(session);
      await sendNotifications(
        `Urgent call alert from ${summary.name}`,
        formatSummary(summary, true)
      );
    }

    sessionStore.save(session);

    if (result.done) {
      await notifyCompletedSession(session);
      sessionStore.delete(callSid);
      res.type('text/xml').send(hangupResponse(result.message, twimlOptions()));
      return;
    }

    res.type('text/xml').send(gatherResponse(result.message, twimlOptions()));
  } catch (error) {
    next(error);
  }
});

app.post('/status', async (req, res, next) => {
  try {
    const callSid = req.body.CallSid;
    const callStatus = req.body.CallStatus;
    const session = callSid ? sessionStore.get(callSid) : null;

    if (session && callStatus === 'completed') {
      await notifyCompletedSession(session);
      sessionStore.delete(callSid);
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).type('text/plain').send('Internal server error');
});

