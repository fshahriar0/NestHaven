const { Resend } = require('resend');

let _client = null;

const getClient = () => {
  if (_client) return _client;

  if (!process.env.RESEND_API_KEY) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL: RESEND_API_KEY is not set.');
    }
    // Dev fallback: log to console instead of sending
    console.warn('⚠  RESEND_API_KEY not set — emails will be logged only');
    return null;
  }

  _client = new Resend(process.env.RESEND_API_KEY);
  return _client;
};

const sendEmail = async ({ to, subject, html }) => {
  const client = getClient();

  if (!client) {
    console.log(`[DEV] Email not sent — would have gone to: ${to} | subject: "${subject}"`);
    return;
  }

  const from = process.env.FROM_EMAIL || 'onboarding@resend.dev';
  const { data, error } = await client.emails.send({ from, to, subject, html });

  if (error) throw new Error(error.message);

  console.log(`✉  Email sent to ${to} | subject: "${subject}" | id: ${data.id}`);
};

const warmTransporter = () => {
  try {
    getClient();
    if (process.env.RESEND_API_KEY) {
      console.log('✓ Resend email client ready');
    }
  } catch (err) {
    console.error('✗ Resend setup failed:', err.message);
    if (process.env.NODE_ENV === 'production') process.exit(1);
  }
};

module.exports = sendEmail;
module.exports.warmTransporter = warmTransporter;
