import { createHash } from 'node:crypto';

const RECIPIENT = 'ronaldotruong2003@gmail.com';
const SUBJECT = 'PageGuide Terminal Study Responses';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  // Reject cross-site browser submissions; the recipient and subject cannot be supplied by clients.
  if (req.headers['sec-fetch-site'] === 'cross-site') {
    return res.status(403).json({ error: 'Cross-site submission is not allowed.' });
  }
  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: 'Invalid JSON.' });
  }
  const { participantId, submissionId, submittedAt, answers } = body || {};
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(participantId || '') || !uuid.test(submissionId || '') ||
      typeof submittedAt !== 'string' || !Number.isFinite(Date.parse(submittedAt)) ||
      !answers || typeof answers !== 'object' || Array.isArray(answers) ||
      !Object.keys(answers).length || JSON.stringify(answers).length > 60000 ||
      Object.values(answers).some(v => !(typeof v === 'string' || typeof v === 'number' ||
        (Array.isArray(v) && v.every(item => typeof item === 'string'))))) {
    return res.status(400).json({ error: 'Invalid study submission.' });
  }
  if (!process.env.RESEND_API_KEY || !process.env.STUDY_EMAIL_FROM) {
    return res.status(503).json({ error: 'Email submission is not configured yet. Please download your responses instead.' });
  }
  const payload = { participantId, submissionId, submittedAt, answers };
  const json = JSON.stringify(payload, null, 2);
  const text = `PageGuide Terminal user study\n\nParticipant ID: ${participantId}\nSubmitted at: ${submittedAt}\n\n` +
    Object.entries(answers).map(([key, value]) => `${key}\n${Array.isArray(value) ? value.join(', ') : value}\n`).join('\n');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        // Identical retries do not send duplicate messages (provider window: 24 hours).
        'Idempotency-Key': `study-${createHash('sha256').update(json).digest('hex')}`,
      },
      body: JSON.stringify({
        from: process.env.STUDY_EMAIL_FROM,
        to: [RECIPIENT],
        subject: SUBJECT,
        text,
        attachments: [{ filename: `pageguide-${participantId}.json`, content: Buffer.from(json).toString('base64') }],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) {
      return res.status(502).json({ error: 'Email could not be sent. Please retry or download your responses.' });
    }
    return res.status(200).json({ success: true });
  } catch {
    return res.status(502).json({ error: 'Email service is unavailable. Please retry or download your responses.' });
  }
}
