// POST /api/team-optin : a team member enrolls in Foam Papi Team Lead Alerts.
// Records the consent evidence in HubSpot, tells the owner, and sends a confirmation text.
// After a new enrollment, add the number to TEAM_ALERT_NUMBERS in Vercel.
import { clean, toE164, readJson, toHubSpot, sendSms, teamNumbers } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const b = await readJson(req);
  if (clean(b.hp_check) || clean(b.companyWebsite)) return res.status(200).json({ ok: true });

  const phone = toE164(b.phone);
  if (!phone || b.smsConsent !== true) return res.status(400).json({ ok: false, error: 'phone_and_consent_required' });

  const stamp = new Date().toISOString();
  const evidence = `TEAM SMS OPT-IN (Foam Papi Team Lead Alerts)\nNumber: ${phone}\nConsent timestamp: ${stamp}\nSource: ${clean(b.page, 300)}\nIP: ${clean(req.headers['x-forwarded-for'], 60)}\nConsent text shown: ${clean(b.consentText, 1200)}`;
  const saved = await toHubSpot(
    { firstname: 'Team opt-in', lastname: phone, email: process.env.TEAM_OPTIN_RECORD_EMAIL || 'info@foampapisouthflorida.com', phone, message: evidence },
    { pageUri: clean(b.page, 300), pageName: 'Team SMS Alert Opt-In' });

  const texted = await sendSms(phone, 'Foam Papi Team Lead Alerts: you are enrolled for new-lead and booking-request alerts. Msg frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out.');
  const owner = teamNumbers()[0];
  if (owner && owner !== phone) await sendSms(owner, `Foam Papi: ${phone} enrolled in Team Lead Alerts. Add it to TEAM_ALERT_NUMBERS in Vercel to start alerts.`);

  return res.status(saved ? 200 : 502).json({ ok: saved, texted });
}
