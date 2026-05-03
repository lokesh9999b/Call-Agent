export class SessionStore {
  constructor() {
    this.sessions = new Map();
  }

  get(callSid) {
    return this.sessions.get(callSid);
  }

  create(callSid) {
    const now = new Date().toISOString();
    const session = {
      callSid,
      state: 'INIT',
      history: [],
      name: null,
      reason: null,
      urgency: null,
      escalationPermission: null,
      urgentAlertSent: false,
      status: 'active',
      silentCount: 0,
      createdAt: now,
      updatedAt: now
    };

    this.sessions.set(callSid, session);
    return session;
  }

  getOrCreate(callSid) {
    return this.get(callSid) || this.create(callSid);
  }

  save(session) {
    session.updatedAt = new Date().toISOString();
    this.sessions.set(session.callSid, session);
    return session;
  }

  delete(callSid) {
    this.sessions.delete(callSid);
  }
}

export const sessionStore = new SessionStore();

