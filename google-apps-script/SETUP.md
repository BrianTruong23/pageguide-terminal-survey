# Collect responses in Google Sheets (works with GitHub Pages)

This saves **completed submissions** to your private Google Sheet and sends an email to **ronaldotruong223@gmail.com**. Deploy and authorize the script as **ronaldotruong2003@gmail.com** to use that account as the sender. Draft answers still autosave only in each participant’s browser. Every email uses the subject **PageGuide Terminal Study Responses**; each participant’s UUID is in the body, attachment, and sheet.

## 1. Create the sheet and install the script

1. Sign in as **ronaldotruong2003@gmail.com**, then open https://sheets.new and name the spreadsheet **PageGuide Study Responses**. If you already have a Sheet, share it with this account as Editor, then open Extensions → Apps Script while signed in as this account.
2. Keep sharing **Restricted**. Participants do not need access to the spreadsheet.
3. Select **Extensions → Apps Script**.
4. Replace the starter code in `Code.gs` with the entire contents of [`Code.gs`](Code.gs) from this directory.
5. Save the project. Select **setupStudy** in the function dropdown and click **Run**.
6. Authorize access to your spreadsheet and sending mail from your Google account. For your own unverified script, Google may show **Advanced → Go to [your project]**. Only proceed if this is the script you created and reviewed.
7. Return to the spreadsheet. A **Responses** tab should exist with headings.

## 2. Deploy as a Web app

1. In Apps Script, select **Deploy → New deployment**.
2. Click the gear next to **Select type**, then choose **Web app**.
3. Make sure you are signed in as **ronaldotruong2003@gmail.com** and set **Execute as: Me**. MailApp sends as the account that authorizes the deployment, not an address in the source code. Create a new deployment from this account and replace the GitHub variable with its new URL. Disable the old deployment if it is no longer used.
4. Set **Who has access: Anyone** (not “Anyone with a Google account”).
5. Click **Deploy** and authorize if prompted.
6. Copy the **Web app URL**, ending in `/exec`, such as:
   `https://script.google.com/macros/s/AKfy.../exec`
7. Open that URL in an incognito window. It should display JSON with `"ready":true` without requiring sign-in.

If your Workspace organization does not allow anonymous Web apps, use an account that allows them or a different backend.

## 3. Connect GitHub Pages

In https://github.com/BrianTruong23/pageguide-terminal-survey :

1. **Settings → Secrets and variables → Actions → Variables → New repository variable**.
2. Name: `VITE_GOOGLE_SCRIPT_URL`.
3. Value: paste the full `/exec` Web app URL.
4. Save it. This URL is public frontend configuration, **not a secret**. Never put a Google password or API key here.
5. Under **Settings → Pages**, choose **GitHub Actions** as the source.
6. Open **Actions → Deploy survey to GitHub Pages → Run workflow → Run workflow** to rebuild with the URL.

Adding/changing a variable does not update an already-built site; rerun the workflow.

For local testing, copy `.env.example` to `.env.local`, set `VITE_GOOGLE_SCRIPT_URL`, and restart `npm run dev`.

## 4. Verify with a test participant

1. Open the deployed survey in an incognito window and complete all sections.
2. Press **Finish & submit responses**.
3. Confirm the completion page says responses were saved.
4. Verify a new row in the **Responses** tab. It contains IDs, answer columns, email status, and full JSON.
5. Check the recipient inbox/spam for **PageGuide Terminal Study Responses**.
6. Repeat in a different private browser session to confirm a different participant UUID.

One browser profile retains the same participant ID, even after refresh. For a shared interview device, export any needed answers and clear this site’s local storage **between participants** (or use separate private sessions). Retrying the same submission does not add duplicate rows. Editing and finishing the study again creates a new submission row with the same participant ID.

## Final reflection columns

The final screen asks two multi-select questions: preferred environments (`preferredEnvironment`) and PageGuide workflows participants would use (`mostUsefulTask`). The latter includes the three study scenarios plus illustrated previews of PDF & papers, Git diff, Track agents, and Big arrow on screen from the PageGuide showcase; the preview workflows were not tried in this study. Participants may add multiple custom workflows in `mostUsefulTaskOther`. These fields are arrays in new responses; the sheet displays their values comma-separated and the full JSON retains the arrays. “No preference,” “None of these,” and “I’m not sure” are exclusive choices. Part A accepts custom agent and task selections and a custom environment. The check-response and checking-habit questions use their fixed choices; previously saved custom checking-habit selections remain visible and removable. The preset “Other” choices have been replaced by the shared Add option control where custom choices remain available; existing saved “Other” text becomes a custom selection on load. Selected values are stored in their usual answer columns; the full JSON retains any added option lists. The older `trust`, `fit`, `improve`, and `extra` columns remain for historical responses but are no longer asked. Update your Apps Script to the latest `Code.gs` and deploy a new version of the existing deployment to add the custom-task column automatically. Until that update, new answers still appear in Full response JSON and email.

## Timing and understanding-check columns

The website records elapsed wall-clock seconds for the whole study, sections A/B/C, and each scenario (including its feedback screen). Time starts when the study opens, survives refreshes, includes idle/background time, and freezes at the first completion. Revisiting a section before completion adds to that section’s time. Existing in-progress sessions start timing when they first load the timer-enabled version; earlier time cannot be recovered.

There is one understanding check at the end of each of the three scenarios. The sheet includes clearly labeled **Scenario 1/2/3 — Understanding question**, **Selected answer**, and **Result** columns, plus **Understanding — Score out of 3**. Results are Correct, Incorrect, Unsure, or Not answered. The selected answer includes its source-line reference. The exact question and selected text are captured when the participant answers, so later wording changes do not overwrite that record.

These also retain the selected answer in the existing `observation…` columns, choice IDs, per-question correctness (1/0), and total correct/answered counts (maximum 3). Earlier step-level check columns are retained for historical records but are no longer collected. Updating the script adds the new columns automatically for new submissions; it does not invent or backfill missing question text for old rows. Participants can continue after a wrong or “I’m not sure” answer; correct answers are not revealed during the study. Scores are for this small research study, not a secure examination.

**For dedicated new columns:** replace the deployed Apps Script code with the latest `Code.gs`, save, then **Deploy → Manage deployments → Edit → Version: New version → Deploy**. Keep the same deployment URL. The script appends missing columns automatically on the next submission without changing old rows. Older rows have blank timing/score columns. Even an older deployed script retains the new fields inside Full response JSON and in email, but it will not create their dedicated columns until updated.

## Troubleshooting and operational limits

- If saving succeeds but email fails, the responses remain in Sheets. Check the row’s email status. Google imposes daily mail and Apps Script execution quotas; quotas vary by account.
- A network/CORS error can occur after Google has already saved the row. The website does **not** claim success for an unreadable response. Retry with the same submission ID to avoid duplicate rows. Do not change the fetch request to `mode: 'no-cors'`: that hides whether a save actually succeeded.
- The frontend uses a `text/plain` POST to avoid a browser preflight request. Google ContentService redirects to a JSON response; test this from the actual deployed origin.
- If the URL asks participants to sign in, redeploy with **Who has access: Anyone**, and use `/exec`, not `/dev`.
- After changing the script, use **Deploy → Manage deployments → Edit → Version: New version → Deploy**. Saving code alone does not update the deployed version.
- Do not rename/delete the response headings. New answer columns are matched by heading and appended automatically; keep the first four metadata columns in place, since duplicate lookup uses column C and email status uses column D.
- Do not publish the spreadsheet itself. Only the submission endpoint is public.
- This public endpoint is suitable for a small, controlled research study, not an abuse-resistant public ingestion service. Anyone who knows its URL could send fabricated responses or consume your mail quota. Validation, fixed recipient, formula protection, and duplicate detection are included; for larger/public campaigns use CAPTCHA and a rate-limited backend.
- The integration is not considered live until you deploy your own script, configure its URL, and verify a real submission. Local tests only use mocks and do not send email or contact Google.
