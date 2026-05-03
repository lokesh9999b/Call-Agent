import { config } from './config.js';

const extractionFallback = (session, speech) => {
  const text = (speech || '').trim();
  const lower = text.toLowerCase();
  const next = {};

  if (!session.name && session.state === 'ASK_NAME') {
    next.name = text.replace(/^my name is\s+/i, '').replace(/^this is\s+/i, '');
  }

  if (!session.reason && session.state === 'ASK_REASON') {
    next.reason = text;
  }

  if (!session.urgency && session.state === 'ASK_URGENCY') {
    if (/(urgent|emergency|asap|immediately|important)/i.test(lower)) {
      next.urgency = 'urgent';
    } else if (/(low|not urgent|whenever|later)/i.test(lower)) {
      next.urgency = 'low';
    } else {
      next.urgency = 'normal';
    }
  }

  if (session.state === 'ASK_ESCALATION_PERMISSION') {
    if (/\b(yes|yeah|yep|please|sure|ok|okay)\b/i.test(lower)) {
      next.escalationPermission = true;
    } else if (/\b(no|nope|not needed|don't|do not)\b/i.test(lower)) {
      next.escalationPermission = false;
    }
  }

  return next;
};

const safeJsonParse = (value) => {
  const match = String(value || '').match(/\{[\s\S]*\}/);
  if (!match) return null;

  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
};

export async function extractCallDetails(session, speech) {
  if (!config.geminiApiKey) {
    return extractionFallback(session, speech);
  }

  const prompt = `
You are extracting structured fields for Lokesh's personal call assistant.

Current session:
${JSON.stringify(
  {
    state: session.state,
    name: session.name,
    reason: session.reason,
    urgency: session.urgency,
    escalationPermission: session.escalationPermission,
    history: session.history.slice(-6)
  },
  null,
  2
)}

Latest caller speech:
${speech}

Return only JSON with keys that can be inferred:
{
  "name": string | null,
  "reason": string | null,
  "urgency": "low" | "normal" | "urgent" | null,
  "escalationPermission": boolean | null
}

Do not invent missing values.
`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json'
          }
        })
      }
    );

    if (!response.ok) {
      return extractionFallback(session, speech);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = safeJsonParse(text);
    return parsed || extractionFallback(session, speech);
  } catch {
    return extractionFallback(session, speech);
  }
}

