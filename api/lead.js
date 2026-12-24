// POST /api/lead : party request from the booking form.
// 1) saves it in HubSpot, 2) texts the team (Team Lead Alerts),
// 3) if the customer opted in, sends a Booking Updates confirmation text.
import { clean, toE164, readJson, toHubSpot, sendSms, teamNumbers } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const b = await readJson(req);
  if (clean(b.hp_check) || clean(b.companyWebsite)) return res.status(200).json({ ok: true }); // honeypot: quietly drop bots

  const name = clean(b.name, 120), email = clean(b.email, 200), phone = clean(b.phone, 40);
  if (!name || !email || !phone) return res.status(400).json({ ok: false, error: 'missing_fields' });

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.replace(/\D/g, '').length < 10) return res.status(400).json({ ok: false, error: 'invalid_fields' });

  const estimate = (Number(b.estimate) || 0).toFixed(2);
  const smsConsent = b.smsConsent === true;
  const summary = [
    `Date: ${clean(b.date, 20)} ${clean(b.time, 20)}`,
    `Event: ${clean(b.event_type, 40)} · Guests: ${clean(b.guests, 10)}`,
    `Address: ${clean(b.address, 200)}`,
    `Cart: ${clean(b.cart, 300) || 'none'}`,
    `Estimate: $${estimate}`,
    `SMS consent (Booking Updates): ${smsConsent ? 'YES at ' + new Date().toISOString() : 'no'}`,
    `Notes: ${clean(b.notes, 800)}`,
  ].join('\n');

  const parts = name.split(/\s+/);
  const ctx = { pageUri: clean(b.page, 300), pageName: 'Foam Papi booking form' };
  if (b.hutk) ctx.hutk = clean(b.hutk, 100);
  const saved = await toHubSpot(
    { firstname: parts[0], lastname: parts.slice(1).join(' '), email, phone, message: 'Party request\n' + summary }, ctx);

  const alert = `New Foam Papi lead: ${name}, ${phone}\n${clean(b.date, 20)} ${clean(b.time, 20)} · ${clean(b.guests, 10)} guests\n${clean(b.address, 120)}\nEst. $${estimate}`;
  const alerted = await Promise.all(teamNumbers().map(n => sendSms(n, alert)));

  const cust = toE164(phone);
  if (smsConsent && cust) {
    await sendSms(cust, `Foam Papi Booking Updates: thanks ${parts[0]}! We got your party request for ${clean(b.date, 20)} and will reach out soon. Msg frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out.`);
  }

  // The lead is safe if either HubSpot or a team phone got it.
  const ok = saved || alerted.some(Boolean);
  return res.status(ok ? 200 : 502).json({ ok });
}
