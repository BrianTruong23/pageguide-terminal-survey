# PageGuide Terminal study

React + Vite participant study with Google Sheets collection, email notifications, and an optional Vercel direct-email endpoint.

## Recommended: Google Sheets + GitHub Pages

Follow **[the step-by-step Google Sheets setup](google-apps-script/SETUP.md)**. Paste `google-apps-script/Code.gs` into the Sheet’s Apps Script editor, deploy it as a public Web app running as you, then set the GitHub Actions repository variable `VITE_GOOGLE_SCRIPT_URL` to its `/exec` URL and rerun deployment.

Completed responses are saved as rows and emailed with unique participant IDs. Drafts remain in browser storage. No paid email service or separate server is needed. A real Google deployment and test submission are required to verify delivery.

## Survey modes

**Admin settings** switches the shared study between **Full** (three required use cases) and **Round Robin** (one highlighted assigned case). Short assignments rotate A → B → C using the latest completed short response in Sheets; drafts are pinned across refreshes. Workflow/final questions remain required. Existing sessions keep their mode; use the admin’s confirmed **Start new participant here** action to test a new version.

This requires the updated Apps Script: paste `Code.gs`, run `setupStudy`, deploy a new version of the existing deployment, then run `showAdminKey` to retrieve the private server-side key. See [admin setup, rotation policy, and new columns](google-apps-script/SETUP.md#admin-control-full-or-round-robin). The key is never bundled with the website. An older deployment safely remains Full. Concurrent starts can share a case because rotation advances on completion, not reservation.

## Terminal and diagrams

The embedded terminal uses the available content width and a larger responsive height; fullscreen remains optional. All three cases share the same black-canvas architecture UI, numbered stage controls, colored source-linked cards, and labeled arrows. Scenario-specific diagram data lives in `public/diagram-model.js`; the renderer and interactions live in `public/pg-playground.html`. On narrow screens the diagram pans inside the terminal without widening the survey. These are frontend-only changes; no Apps Script update is needed.

## Run

```sh
npm install
npm run dev
npm run build
```

Vite serves the frontend only. To test the email endpoint locally, use `npx vercel dev` with the server environment configured.

## Alternative: direct email on Vercel

1. Deploy this repository to Vercel (Vite preset). The `api/send-responses.js` function is deployed automatically.
2. Create a Resend account and verify a sending domain.
3. In Vercel → Project → Settings → Environment Variables, set:
   - `RESEND_API_KEY`: your Resend API key.
   - `STUDY_EMAIL_FROM`: e.g. `PageGuide Research <study@your-verified-domain.com>`.
4. Redeploy and complete a study to verify actual delivery.

Do not put the key in frontend code or a `VITE_` variable. Without these settings the site still works, but email submission reports a failure and offers retry/download. Static-only hosting does not run this endpoint.

All completed responses go to **ronaldotruong223@gmail.com** with the fixed subject **PageGuide Terminal Study Responses**. The message body and JSON attachment contain a random participant UUID and submission timestamp. The participant UUID persists with the study in that browser; retries retain it. A different browser/profile (or clearing this site's local storage before a new participant starts) creates a new participant ID.

Responses remain in localStorage while completing the study. Pressing **Finish & send responses** transmits them via the server and Resend. The completion page only reports success after the provider accepts the email; this does not guarantee inbox delivery. Identical retries are deduplicated by Resend for 24 hours. Downloads remain available if sending fails. No participant name/email is collected.

For a public study, enable Vercel firewall/rate-limit protection for `/api/send-responses` to reduce automated abuse. The endpoint fixes the recipient and rejects cross-site browser requests, but this is not bot protection.

## Local checks

```sh
node --test tests/*.test.js
```

The checks mock Google and the email provider; they do not send real emails or write to a real spreadsheet.
