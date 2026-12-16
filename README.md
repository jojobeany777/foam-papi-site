# Foam Papi South Florida website

Static site plus two small Vercel Functions. No build step.

- `index.html` home page (packages, cart, booking form, map, gallery, Instagram)
- `privacy-policy.html`, `terms-and-conditions.html`, `team-sms-opt-in.html`
- `api/lead.js` booking form: saves to HubSpot, texts the team, texts the customer if they opted in
- `api/team-optin.js` Team Lead Alerts enrollment: records consent in HubSpot and sends a confirmation text
- `img/` images and the hero video

## Deploy on Vercel

1. Vercel › Create New › Project › import this repo. Framework preset: **Other**. No build command.
2. Add these Environment Variables (Settings › Environment Variables):

| Name | What it is |
|---|---|
| `TWILIO_ACCOUNT_SID` | From the Twilio console |
| `TWILIO_AUTH_TOKEN` | From the Twilio console |
| `TWILIO_MESSAGING_SERVICE_SID` | The Messaging Service tied to your approved A2P 10DLC campaign (or use `TWILIO_FROM_NUMBER`) |
| `TWILIO_FROM_NUMBER` | Only if you don't use a Messaging Service, e.g. +19545550123 |
| `TEAM_ALERT_NUMBERS` | Comma-separated team mobiles that get new-lead texts. The first one also gets enrollment notices |
| `HUBSPOT_PORTAL_ID` | Optional, defaults to 247031804 |
| `HUBSPOT_FORM_ID` | Optional, defaults to the current site's form |

Texts are skipped quietly until the Twilio values are set, so the site works without them.

3. Open the preview URL, send one test booking and one team opt-in, and check HubSpot and your phone.
4. Go live: Settings › Domains › add `www.foampapisouthflorida.com` and `foampapisouthflorida.com`, then copy the DNS records Vercel shows into GoDaddy DNS.

## Google Analytics

Replace `G-XXXXXXXXXX` near the top of `index.html` with the GA4 Measurement ID.
