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
  'understanding_total_correct', 'understanding_total_answered', 'understanding_total_possible',
  'survey_mode', 'assigned_use_case', 'completed_use_cases', 'required_use_cases', 'round_robin_assignment_id'
];
const MODE_COLUMNS = [
  { header: 'Survey mode', key: 'survey_mode' },
  { header: 'Assigned use case', key: 'assigned_use_case' },
  { header: 'Completed use cases', key: 'completed_use_cases' },
  { header: 'Required use cases', key: 'required_use_cases' },
  { header: 'Round Robin assignment ID', key: 'round_robin_assignment_id' },
  { header: 'Understanding — Score', key: 'understanding_total_correct' },
  { header: 'Understanding — Maximum score', key: 'understanding_total_possible' }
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
    .concat(FIELDS, UNDERSTANDING_COLUMNS.concat(MODE_COLUMNS).map(function(column) { return column.header; }), ['Full response JSON']);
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
  setupModeProperties_();
  assignmentSheet_(spreadsheet, true);
  // Makes Google request mail authorization during setup, not during a participant submission.
  console.log('Ready. Remaining daily email quota: ' + MailApp.getRemainingDailyQuota());
}

function doGet() {
  try { return jsonResponse_(studyConfiguration_()); }
  catch (error) { return jsonResponse_({ success: false, error: 'Study configuration is unavailable. Please retry.' }); }
}

function doPost(e) {
  let payload;
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 45000) throw new Error('Invalid submission size.');
    payload = JSON.parse(raw);
    if (payload && payload.action) return handleStudyAction_(payload);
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
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheetByName(TAB_NAME);
    if (!sheet) throw new Error('Missing response tab.');
    const study = submissionStudy_(payload, spreadsheet);
    if (study.error) return jsonResponse_({ success: false, error: study.error });
    payload.studyMode = study.mode;
    payload.assignedScenario = study.assignedScenario;
    payload.assignmentId = study.metadata.round_robin_assignment_id || null;
    Object.assign(payload.answers, study.metadata);
    if (study.mode === 'round-robin') normalizeShortScores_(payload.answers, study.assignedScenario);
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
      UNDERSTANDING_COLUMNS.concat(MODE_COLUMNS).forEach(function(column) { record[column.header] = column.header === 'Understanding — Score out of 3' && study.mode === 'round-robin' ? '' : payload.answers[column.key]; });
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

// Admin controls and assignments are server-side: no admin key is exposed by GET.
function validUUID_(value) { return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value || ''); }
function setupModeProperties_() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('STUDY_MODE')) props.setProperty('STUDY_MODE', 'full');
  if (!props.getProperty('STUDY_ADMIN_KEY')) props.setProperty('STUDY_ADMIN_KEY', Utilities.getUuid() + Utilities.getUuid());
}
function showAdminKey() {
  setupModeProperties_();
  console.log('Admin key (keep private): ' + PropertiesService.getScriptProperties().getProperty('STUDY_ADMIN_KEY'));
}
function currentMode_() { return PropertiesService.getScriptProperties().getProperty('STUDY_MODE') === 'round-robin' ? 'round-robin' : 'full'; }
function assignmentSheet_(spreadsheet, create) {
  let sheet = spreadsheet.getSheetByName('Study assignments');
  if (!sheet && create) { sheet = spreadsheet.insertSheet('Study assignments'); sheet.appendRow(['Participant ID', 'Assignment ID', 'Use case', 'Assigned at (UTC)']); sheet.setFrozenRows(1); }
  return sheet;
}
function assignedStudy_(spreadsheet, participantId) {
  const sheet = assignmentSheet_(spreadsheet, false);
  if (!sheet || sheet.getLastRow() < 2) return null;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  const row = rows.find(function(values) { return values[0] === participantId; });
  if (!row) return null;
  const index = ['A','B','C'].indexOf(String(row[2]));
  if (index < 0 || !validUUID_(row[1])) throw new Error('Invalid stored assignment.');
  return { mode: 'round-robin', assignedScenario: index, assignmentId: row[1] };
}
function nextShortScenario_(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return 0;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const modeIndex = headers.indexOf('survey_mode'), modeAlias = headers.indexOf('Survey mode');
  const caseIndex = headers.indexOf('assigned_use_case'), caseAlias = headers.indexOf('Assigned use case');
  const timeIndex = headers.indexOf('Received at (UTC)');
  let latestTime = -1, latestScenario = -1;
  sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues().forEach(function(row) {
    const mode = String((modeIndex >= 0 && row[modeIndex]) || (modeAlias >= 0 && row[modeAlias]) || '').toLowerCase().replace(/[ -]/g, '');
    const label = String((caseIndex >= 0 && row[caseIndex]) || (caseAlias >= 0 && row[caseAlias]) || '');
    const index = ['A','B','C'].indexOf(label);
    if (mode !== 'roundrobin' || index < 0) return;
    const time = timeIndex >= 0 ? (new Date(row[timeIndex]).getTime() || 0) : 0;
    if (time >= latestTime) { latestTime = time; latestScenario = index; }
  });
  return latestScenario < 0 ? 0 : (latestScenario + 1) % 3;
}
function studyConfiguration_() {
  const id = PropertiesService.getScriptProperties().getProperty('STUDY_SPREADSHEET_ID');
  const spreadsheet = id ? SpreadsheetApp.openById(id) : null;
  return { success: true, service: 'PageGuide study', ready: Boolean(id), mode: currentMode_(), nextScenario: nextShortScenario_(spreadsheet && spreadsheet.getSheetByName(TAB_NAME)), available: true };
}
function equalAdminKey_(input, expected) {
  if (typeof input !== 'string' || !expected || input.length !== expected.length) return false;
  let difference = 0; for (let i = 0; i < expected.length; i++) difference |= input.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}
function handleStudyAction_(payload) {
  if (!['admin_set_mode','assign_scenario'].includes(payload.action)) return jsonResponse_({ success: false, error: 'Unknown study action. Deploy the latest Apps Script.' });
  if (payload.action === 'admin_set_mode') {
    const key = PropertiesService.getScriptProperties().getProperty('STUDY_ADMIN_KEY');
    if (!equalAdminKey_(payload.adminKey, key)) return jsonResponse_({ success: false, error: 'Invalid admin key. Run showAdminKey in your Apps Script project to retrieve it.' });
    if (!['full','round-robin'].includes(payload.mode)) return jsonResponse_({ success: false, error: 'Invalid survey mode.' });
  } else if (!validUUID_(payload.participantId)) return jsonResponse_({ success: false, error: 'Invalid participant ID.' });
  const lock = LockService.getScriptLock(); let acquired = false;
  try {
    acquired = lock.tryLock(10000);
    if (!acquired) return jsonResponse_({ success: false, error: 'The study is busy. Please retry shortly.' });
    const id = PropertiesService.getScriptProperties().getProperty('STUDY_SPREADSHEET_ID');
    if (!id) return jsonResponse_({ success: false, error: 'Run setupStudy in Apps Script first.' });
    if (payload.action === 'admin_set_mode') {
      PropertiesService.getScriptProperties().setProperty('STUDY_MODE', payload.mode);
      return jsonResponse_(studyConfiguration_());
    }
    const spreadsheet = SpreadsheetApp.openById(id);
    const existing = assignedStudy_(spreadsheet, payload.participantId);
    if (existing) return jsonResponse_({ success: true, study: existing });
    if (currentMode_() === 'full') return jsonResponse_({ success: true, study: { mode: 'full', assignedScenario: null, assignmentId: null } });
    const index = nextShortScenario_(spreadsheet.getSheetByName(TAB_NAME));
    const assignmentId = Utilities.getUuid();
    assignmentSheet_(spreadsheet, true).appendRow([payload.participantId, assignmentId, ['A','B','C'][index], new Date().toISOString()]);
    SpreadsheetApp.flush();
    return jsonResponse_({ success: true, study: { mode: 'round-robin', assignedScenario: index, assignmentId: assignmentId } });
  } catch (error) { return jsonResponse_({ success: false, error: 'Could not load or update study settings. Please retry.' }); }
  finally { if (acquired) lock.releaseLock(); }
}
function caseRules_() {
  return [
    { key: 'understanding_0_2_choice', choices: ['all','fallback','link','unsure'], correct: 'fallback', ratings: ['rating0-understand-code','rating0-understand-diagram','rating0-accept-code','rating0-accept-live'] },
    { key: 'understanding_1_0_choice', choices: ['threshold','raw','discount','unsure'], correct: 'raw', ratings: ['rating1-highlight','rating1-explanation'] },
    { key: 'understanding_2_0_choice', choices: ['calculation','last-return','branch','unsure'], correct: 'branch', ratings: ['rating2-highlight','rating2-explanation'] }
  ];
}
function caseComplete_(answers, index) {
  const rule = caseRules_()[index];
  return rule.choices.indexOf(answers[rule.key]) >= 0 && rule.ratings.every(function(key) { const value = answers[key]; return value === 'not-seen' || (Number.isInteger(value) && value >= 1 && value <= 7); });
}
function submissionStudy_(payload, spreadsheet) {
  if (payload.studyMode && !['full','round-robin'].includes(payload.studyMode)) return { error: 'Invalid study mode.' };
  const assigned = assignedStudy_(spreadsheet, payload.participantId);
  const short = payload.studyMode === 'round-robin' || Boolean(assigned);
  if (short && (!assigned || payload.assignmentId !== assigned.assignmentId || payload.assignedScenario !== assigned.assignedScenario)) return { error: 'Your assignment could not be verified. Reload the study and retry.' };
  if (short && !caseComplete_(payload.answers, assigned.assignedScenario)) return { error: 'Complete the understanding check and ratings for your assigned use case before submitting.' };
  const indices = short ? [assigned.assignedScenario] : [0,1,2];
  return { mode: short ? 'round-robin' : 'full', assignedScenario: short ? assigned.assignedScenario : null, metadata: {
    survey_mode: short ? 'Round Robin' : 'Full', assigned_use_case: short ? ['A','B','C'][assigned.assignedScenario] : '',
    completed_use_cases: indices.filter(function(index) { return caseComplete_(payload.answers,index); }).map(function(index) { return ['A','B','C'][index]; }),
    required_use_cases: short ? 1 : 3, round_robin_assignment_id: short ? assigned.assignmentId : '', understanding_total_possible: short ? 1 : 3
  } };
}
function normalizeShortScores_(answers, index) {
  const rule = caseRules_()[index], selected = answers[rule.key];
  answers.understanding_total_correct = selected === rule.correct ? 1 : 0;
  answers.understanding_total_answered = 1;
  answers[rule.key.replace('_choice','_correct')] = answers.understanding_total_correct;
  answers['understanding_scenario_' + (index + 1) + '_result'] = selected === 'unsure' ? 'Unsure' : selected === rule.correct ? 'Correct' : 'Incorrect';
  [0,1,2].forEach(function(other) { if (other !== index) {
    const prefix = 'understanding_scenario_' + (other + 1);
    answers[prefix + '_question'] = 'Not assigned'; answers[prefix + '_answer'] = 'Not assigned'; answers[prefix + '_result'] = 'Not assigned';
    delete answers[caseRules_()[other].key.replace('_choice','_correct')];
  } });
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
