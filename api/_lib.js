// Shared helpers for the Foam Papi serverless functions.
// All settings come from Vercel environment variables (see README.md).

const HUBSPOT_PORTAL = process.env.HUBSPOT_PORTAL_ID || '247031804';
const HUBSPOT_FORM = process.env.HUBSPOT_FORM_ID || 'a2aa6b99-c7a5-43c4-98f2-e5d932830d2d';

export function clean(v, max = 500) {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

export function toE164(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (d.length === 10) return '+1' + d;
  if (d.length === 11 && d.startsWith('1')) return '+' + d;
  return null;
}

export async function readJson(req) {
  try { if (req.body && typeof req.body === 'object') return req.body; } catch { return {}; } // Vercel throws here on invalid JSON
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}

// Submit to Foam Papi's HubSpot form (server side).
export async function toHubSpot(fields, context = {}) {
  try {
    const res = await fetch(
      `https://api.hsforms.com/submissions/v3/integration/submit/${HUBSPOT_PORTAL}/${HUBSPOT_FORM}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: Object.entries(fields).map(([name, value]) => ({ name, value: String(value ?? '') })), context }) }
    );
    if (!res.ok) console.error('HubSpot error', res.status, await res.text());
    return res.ok;
  } catch (e) { console.error('HubSpot unreachable', e.message); return false; }
}

// Send one SMS through Twilio. Does nothing if Twilio is not configured.
export async function sendSms(to, body) {
  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER, service = process.env.TWILIO_MESSAGING_SERVICE_SID;
  if (!sid || !token || (!from && !service) || !to) return false;
  const form = new URLSearchParams({ To: to, Body: body });
  if (service) form.set('MessagingServiceSid', service); else form.set('From', from);
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!res.ok) console.error('Twilio error', res.status, await res.text());
    return res.ok;
  } catch (e) { console.error('Twilio unreachable', e.message); return false; }
}

export function teamNumbers() {
  return String(process.env.TEAM_ALERT_NUMBERS || '').split(',').map(toE164).filter(Boolean);
}
