import { database, json } from '../lib/inquiries.mjs';

export default async function inquiries(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { error: 'Use the project inquiry form to send your details.' });
  }
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    return json(res, 415, { error: 'Use the project inquiry form to send your details.' });
  }

  let payload;
  try {
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      body += chunk;
      if (Buffer.byteLength(body) > 16384) {
        return json(res, 413, { error: 'Please shorten your project description.' });
      }
    }
    payload = JSON.parse(body);
  } catch {
    return json(res, 400, { error: 'Check your details and try again.' });
  }

  const fields = { name: 120, phone: 32, email: 254, purpose: 3000 };
  const record = {};
  for (const [field, max] of Object.entries(fields)) {
    const value = typeof payload?.[field] === 'string' ? payload[field].trim() : '';
    if (!value || value.length > max || value.includes('\0')) {
      return json(res, 400, { error: 'Complete each field and keep your project description within 3,000 characters.' });
    }
    record[field] = value;
  }
  const digits = record.phone.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15 || !/^\+?[\d ().-]+$/.test(record.phone)) {
    return json(res, 400, { error: 'Enter a valid phone number, including your country code if applicable.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) {
    return json(res, 400, { error: 'Enter a valid email address.' });
  }

  try {
    await database({}, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) });
    return json(res, 201, { received: true });
  } catch (error) {
    console.error('Inquiry could not be saved:', error.message);
    return json(res, 503, { error: 'We couldn’t save your inquiry right now. Try again shortly or email tekviodigitals@gmail.com.' });
  }
}
