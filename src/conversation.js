import { config } from './config.js';
import { extractCallDetails } from './ai.js';

const normalizeUrgency = (value) => {
  if (!value) return null;
  const normalized = String(value).toLowerCase();
  if (['low', 'normal', 'urgent'].includes(normalized)) return normalized;
  return null;
};

const mergeExtraction = (session, details) => {
  if (details.name && !session.name) session.name = String(details.name).trim();
  if (details.reason && !session.reason) {
    session.reason = String(details.reason).trim();
  }

  const urgency = normalizeUrgency(details.urgency);
  if (urgency && !session.urgency) session.urgency = urgency;

  if (
    details.escalationPermission === true ||
    details.escalationPermission === false
  ) {
    session.escalationPermission = details.escalationPermission;
  }
};

export function nextPrompt(session) {
  if (!session.name) {
    session.state = 'ASK_NAME';
    return 'May I know your name, please?';
  }

  if (!session.reason) {
    session.state = 'ASK_REASON';
    return `Thanks ${session.name}. What is the reason for your call?`;
  }

  if (!session.urgency) {
    session.state = 'ASK_URGENCY';
    return 'How urgent is this: low, normal, or urgent?';
  }

  if (session.urgency === 'urgent' && session.escalationPermission === null) {
    session.state = 'ASK_ESCALATION_PERMISSION';
    return `This sounds urgent. Would you like me to alert ${config.ownerName} right away?`;
  }

  session.state = 'COMPLETE';
  session.status = 'completed';
  return "Thanks, I'll pass this message to Lokesh.";
}

export async function advanceConversation(session, speech) {
  const cleanedSpeech = String(speech || '').trim();

  if (session.state === 'INIT') {
    session.state = 'ASK_NAME';
    return { message: `${config.intro} May I know your name, please?`, done: false };
  }

  if (!cleanedSpeech) {
    session.silentCount += 1;
    if (session.silentCount >= 2) {
      session.status = 'completed';
      session.state = 'COMPLETE';
      return {
        message:
          "Sorry, I couldn't hear anything. I'll end the call now. Thank you.",
        done: true
      };
    }

    return {
      message: "Sorry, I didn't catch that. Could you please repeat?",
      done: false
    };
  }

  session.silentCount = 0;
  session.history.push({ role: 'caller', text: cleanedSpeech, at: new Date().toISOString() });

  const extracted = await extractCallDetails(session, cleanedSpeech);
  mergeExtraction(session, extracted || {});

  const message = nextPrompt(session);
  session.history.push({ role: 'assistant', text: message, at: new Date().toISOString() });

  return { message, done: session.status === 'completed' };
}

export function buildSummary(session) {
  return {
    callSid: session.callSid,
    name: session.name || 'Unknown',
    reason: session.reason || 'No reason captured',
    urgency: session.urgency || 'normal',
    escalationPermission: session.escalationPermission,
    timestamp: new Date().toISOString()
  };
}

export function formatSummary(summary, urgent = false) {
  const title = urgent ? 'URGENT Call Alert' : 'Missed Call Summary';
  return [
    title,
    '',
    `Name: ${summary.name}`,
    `Reason: ${summary.reason}`,
    `Urgency: ${String(summary.urgency).toUpperCase()}`,
    `Escalation permission: ${
      summary.escalationPermission === null
        ? 'Not applicable'
        : summary.escalationPermission
          ? 'Yes'
          : 'No'
    }`,
    `Time: ${summary.timestamp}`,
    `Call SID: ${summary.callSid}`
  ].join('\n');
}

