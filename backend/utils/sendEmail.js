const nodemailer = require('nodemailer');

// Build a reusable transporter — created once per process, not per email.
// In production SMTP_HOST must be set; failing to do so would silently swallow
// all emails (verification, password reset, enquiry notifications).
let _transporter = null;

const getTransporter = async () => {
  if (_transporter) return _transporter;

  if (process.env.SMTP_HOST) {
    _transporter = nodemailer.createTransport({
      host:   process.env.SMTP_HOST,
      port:   Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_PORT === '465',
      auth:   { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      pool:   true,        // keep-alive connection pool for burst sends
      maxConnections: 5,
    });

    // Validate credentials at startup — throws if SMTP is misconfigured
    await _transporter.verify();
    console.log('✓ SMTP transporter ready');
  } else if (process.env.NODE_ENV === 'production') {
    // In production with no SMTP config, crash loudly rather than silently
    // failing every email for real users.
    throw new Error(
      'FATAL: SMTP_HOST is not set. Email cannot be sent in production. ' +
      'Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in your Render environment variables.'
    );
  } else {
    // Dev-only Ethereal fallback — captured emails visible at the logged URL
    const testAccount = await nodemailer.createTestAccount();
    _transporter = nodemailer.createTransport({
      host:   'smtp.ethereal.email',
      port:   587,
      secure: false,
      auth:   { user: testAccount.user, pass: testAccount.pass },
    });
    console.log('\n⚠  SMTP not configured — using Ethereal dev capture');
  }

  return _transporter;
};

const sendEmail = async ({ to, subject, html }) => {
  const transporter = await getTransporter();

  const info = await transporter.sendMail({
    from:    process.env.FROM_EMAIL || '"NestHaven" <no-reply@nesthaven.fi>',
    to,
    subject,
    html,
  });

  if (!process.env.SMTP_HOST) {
    console.log(`\n📧  Email preview (dev): ${nodemailer.getTestMessageUrl(info)}\n`);
  }
};

module.exports = sendEmail;
