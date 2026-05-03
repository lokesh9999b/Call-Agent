const escapeXml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

export function gatherResponse(message, options = {}) {
  const action = options.action || '/voice';
  const voice = options.voice || 'alice';
  const language = options.language || 'en-IN';
  const timeout = options.timeout || 5;
  const speechTimeout = options.speechTimeout || 'auto';

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Response>',
    `<Gather input="speech" action="${escapeXml(action)}" method="POST" timeout="${timeout}" speechTimeout="${escapeXml(speechTimeout)}">`,
    `<Say voice="${escapeXml(voice)}" language="${escapeXml(language)}">${escapeXml(message)}</Say>`,
    '</Gather>',
    `<Say voice="${escapeXml(voice)}" language="${escapeXml(language)}">Sorry, I did not catch that.</Say>`,
    `<Redirect method="POST">${escapeXml(action)}</Redirect>`,
    '</Response>'
  ].join('');
}

export function hangupResponse(message, options = {}) {
  const voice = options.voice || 'alice';
  const language = options.language || 'en-IN';

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Response>',
    `<Say voice="${escapeXml(voice)}" language="${escapeXml(language)}">${escapeXml(message)}</Say>`,
    '<Hangup />',
    '</Response>'
  ].join('');
}

