# AI Call Assistant for Lokesh

Node.js + Express MVP that answers Twilio calls when Lokesh is busy, collects a caller's name, reason, urgency, asks permission for urgent escalation, and sends summaries by Email.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and fill in the keys.

3. Start the server:

```bash
npm run dev
```

4. Expose locally with ngrok:

```bash
ngrok http 10000
```

5. In Twilio, configure your phone number:

- Voice webhook: `https://your-ngrok-url.ngrok-free.app/voice`
- HTTP method: `POST`
- Status callback: `https://your-ngrok-url.ngrok-free.app/status`
- Status callback events: completed

## Render Deployment

1. Push this repo to GitHub.
2. Create a Render Web Service from the repo.
3. Use:
   - Build command: `npm install`
   - Start command: `npm start`
   - Health check path: `/health`
4. Add the environment variables from `.env.example`.
5. Update Twilio webhooks to:
   - `https://your-service.onrender.com/voice`
   - `https://your-service.onrender.com/status`

## Endpoints

- `GET /health`: health check.
- `POST /voice`: Twilio voice webhook.
- `POST /status`: Twilio call status callback.

## Notes

- Sessions are in memory for MVP, so active calls are lost if the process restarts.
- Supabase can be added later for call history and dashboard storage.
- Urgent escalation means an immediate notification, not call forwarding.
- WhatsApp can be enabled later by setting `NOTIFICATION_CHANNELS=email,whatsapp` and adding CallMeBot credentials.
