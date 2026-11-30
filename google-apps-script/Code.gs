// Paste this entire file into Extensions → Apps Script in your Google Sheet.
// Run setupStudy() once, authorize it, then deploy as a public Web app.
// Sender is the Google account that authorizes/deploys this Web app.
// Deploy as ronaldotruong2003@gmail.com with Execute as: Me.
const STUDY_RECIPIENT = 'ronaldotruong223@gmail.com';
const STUDY_SUBJECT = 'PageGuide Terminal Study Responses';
const TAB_NAME = 'Responses';
const FIELDS = [
  'agents', 'otherAgent', 'tasks', 'check', 'checkDetail', 'environment',
  'observation0-0', 'observation0-1', 'observation0-2',
  'rating0-understand-code', 'rating0-understand-diagram',
  'rating0-accept-diagram', 'rating0-accept-code', 'rating0-accept-live', 'reflection0',
  'observation1-0', 'rating1-highlight', 'rating1-explanation', 'reflection1',
  'observation2-0', 'rating2-highlight', 'rating2-explanation', 'reflection2',
  'trust', 'fit', 'improve', 'extra', // Historical final questions; retained for older records.
  'preferredEnvironment', 'mostUsefulTask', 'mostUsefulTaskOther',
  'taskOther', 'checkActions', 'checkDuration', 'checkFindings',
  'timing_total_seconds', 'timing_A_seconds', 'timing_B_seconds', 'timing_C_seconds',
  'timing_scenario_1_seconds', 'timing_scenario_2_seconds', 'timing_scenario_3_seconds',
  'understanding_0_0_choice', 'understanding_0_1_choice', 'understanding_0_2_choice',
  'understanding_1_0_choice', 'understanding_2_0_choice',
  'understanding_0_0_correct', 'understanding_0_1_correct', 'understanding_0_2_correct',
  'understanding_1_0_correct', 'understanding_2_0_correct',
  'understanding_total_correct', 'understanding_total_answered'
];

const UNDERSTANDING_COLUMNS = [
  { header: 'Scenario 1 — Understanding question', key: 'understanding_scenario_1_question' },
  { header: 'Scenario 1 — Selected answer', key: 'understanding_scenario_1_answer' },
  { header: 'Scenario 1 — Result', key: 'understanding_scenario_1_result' },
  { header: 'Scenario 2 — Understanding question', key: 'understanding_scenario_2_question' },
  { header: 'Scenario 2 — Selected answer', key: 'understanding_scenario_2_answer' },
  { header: 'Scenario 2 — Result', key: 'understanding_scenario_2_result' },
  { header: 'Scenario 3 — Understanding question', key: 'understanding_scenario_3_question' },
  { header: 'Scenario 3 — Selected answer', key: 'understanding_scenario_3_answer' },
  { header: 'Scenario 3 — Result', key: 'understanding_scenario_3_result' },
  { header: 'Understanding — Score out of 3', key: 'understanding_total_correct' }
];

function responseHeaders_() {
  return ['Received at (UTC)', 'Participant ID', 'Submission ID', 'Email status']
    .concat(FIELDS, UNDERSTANDING_COLUMNS.map(function(column) { return column.header; }), ['Full response JSON']);
}

function ensureHeaders_(sheet) {
  const desired = responseHeaders_();
  if (sheet.getLastRow() === 0) { sheet.appendRow(desired); return desired; }
  const existing = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const missing = desired.filter(function(header) { return existing.indexOf(header) < 0; });
  // Append new columns, preserving the positions and values of all existing records.
  if (missing.length) sheet.getRange(1, existing.length + 1, 1, missing.length).setValues([missing]);
  return existing.concat(missing);
}

function setupStudy() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('Open Apps Script from your Google Sheet first.');
  PropertiesService.getScriptProperties().setProperty('STUDY_SPREADSHEET_ID', spreadsheet.getId());
  const sheet = spreadsheet.getSheetByName(TAB_NAME) || spreadsheet.insertSheet(TAB_NAME);
  ensureHeaders_(sheet);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, sheet.getLastColumn()).setFontWeight('bold').setBackground('#fff0e2');
  // Makes Google request mail authorization during setup, not during a participant submission.
  console.log('Ready. Remaining daily email quota: ' + MailApp.getRemainingDailyQuota());
}

function doGet() {
  return jsonResponse_({ service: 'PageGuide study', ready: Boolean(PropertiesService.getScriptProperties().getProperty('STUDY_SPREADSHEET_ID')) });
}

function doPost(e) {
  let payload;
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 45000) throw new Error('Invalid submission size.');
    payload = JSON.parse(raw);
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuid.test(payload.participantId || '') || !uuid.test(payload.submissionId || '') ||
        !payload.answers || typeof payload.answers !== 'object' || Array.isArray(payload.answers) ||
        !Object.keys(payload.answers).length || JSON.stringify(payload.answers).length > 40000 ||
        typeof payload.submittedAt !== 'string' || isNaN(Date.parse(payload.submittedAt)) ||
        Object.values(payload.answers).some(function(v) {
          return !(typeof v === 'string' || typeof v === 'number' ||
            (Array.isArray(v) && v.every(function(item) { return typeof item === 'string'; })));
        })) throw new Error('Invalid study responses.');
  } catch (err) {
    return jsonResponse_({ success: false, error: 'Invalid study submission.' });
  }

  const lock = LockService.getScriptLock();
  let acquired = false;
  try {
    acquired = lock.tryLock(10000);
    if (!acquired) return jsonResponse_({ success: false, error: 'The study is busy. Please retry shortly.' });
    const spreadsheetId = PropertiesService.getScriptProperties().getProperty('STUDY_SPREADSHEET_ID');
    if (!spreadsheetId) throw new Error('Run setupStudy first.');
    const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(TAB_NAME);
    if (!sheet) throw new Error('Missing response tab.');
    const headers = ensureHeaders_(sheet);
    let row = 0;
    if (sheet.getLastRow() > 1) {
      const match = sheet.getRange(2, 3, sheet.getLastRow() - 1, 1)
        .createTextFinder(payload.submissionId).matchEntireCell(true).findNext();
      if (match) row = match.getRow();
    }
    if (!row) {
      const record = {
        'Received at (UTC)': new Date().toISOString(),
        'Participant ID': payload.participantId,
        'Submission ID': payload.submissionId,
        'Email status': 'Pending',
        'Full response JSON': JSON.stringify(payload)
      };
      FIELDS.forEach(function(key) { record[key] = payload.answers[key]; });
      UNDERSTANDING_COLUMNS.forEach(function(column) { record[column.header] = payload.answers[column.key]; });
      sheet.appendRow(headers.map(function(header) { return safeCell_(record[header]); }));
      row = sheet.getLastRow();
      SpreadsheetApp.flush(); // Save first, even if sending email fails or a quota is exhausted.
    }
    const statusCell = sheet.getRange(row, 4);
    if (statusCell.getValue() !== 'Sent') {
      try {
        const text = 'Participant ID: ' + payload.participantId + '\nSubmitted: ' + payload.submittedAt + '\n\n' +
          Object.keys(payload.answers).map(function(key) {
            const value = payload.answers[key];
            return key + '\n' + (Array.isArray(value) ? value.join(', ') : value);
          }).join('\n\n');
        MailApp.sendEmail({
          to: STUDY_RECIPIENT,
          subject: STUDY_SUBJECT,
          body: text,
          attachments: [Utilities.newBlob(JSON.stringify(payload, null, 2), 'application/json', 'pageguide-' + payload.participantId + '.json')]
        });
        statusCell.setValue('Sent');
      } catch (mailError) {
        statusCell.setValue('Not sent — check mail quota or authorization');
        // The response is still safely stored. Do not tell the participant it was lost.
      }
    }
    return jsonResponse_({ success: true, saved: true, emailSent: statusCell.getValue() === 'Sent' });
  } catch (err) {
    return jsonResponse_({ success: false, error: 'Could not save responses. Please retry or download a copy.' });
  } finally {
    if (acquired) lock.releaseLock();
  }
}

function safeCell_(value) {
  if (value === undefined || value === null) return '';
  if (typeof value === 'number') return value;
  const text = Array.isArray(value) ? value.join(', ') : String(value);
  // Treat participant answers as text, never executable spreadsheet formulas.
  return /^[\s]*[=+\-@]/.test(text) ? "'" + text : text;
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
