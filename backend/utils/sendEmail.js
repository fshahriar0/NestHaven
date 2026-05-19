const nodemailer = require('nodemailer');

let _transporter = null;
let _verified    = false;

const getTransporter = async () => {
  if (_transporter && _verified) return _transporter;

  if (process.env.SMTP_HOST) {
    _transporter = nodemailer.createTransport({
      host:   process.env.SMTP_HOST,
      port:   Number(process.env.SMTP_PORT) || 587,
      // port 465 uses implicit TLS; 587 uses STARTTLS
      secure: Number(process.env.SMTP_PORT) === 465,
      auth:   { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      // No connection pool — Gmail rejects persistent connections from free servers
      tls: { rejectUnauthorized: true },
    });

    await _transporter.verify();
    _verified = true;
    console.log(`✓ SMTP transporter ready (${process.env.SMTP_HOST}:${process.env.SMTP_PORT})`);
  } else if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'FATAL: SMTP_HOST is not set. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in Render env vars.'
    );
  } else {
    const testAccount = await nodemailer.createTestAccount();
    _transporter = nodemailer.createTransport({
      host:   'smtp.ethereal.email',
      port:   587,
      secure: false,
      auth:   { user: testAccount.user, pass: testAccount.pass },
    });
    _verified = true;
    console.log('⚠  SMTP not configured — using Ethereal dev capture');
    console.log(`   Ethereal user: ${testAccount.user}`);
  }

  return _transporter;
};

const sendEmail = async ({ to, subject, html }) => {
  const transporter = await getTransporter();

  const info = await transporter.sendMail({
    from: `"NestHaven" <${process.env.FROM_EMAIL || 'no-reply@nesthaven.fi'}>`,
    to,
    subject,
    html,
  });

  console.log(`✉  Email sent to ${to} | subject: "${subject}" | msgId: ${info.messageId}`);

  if (!process.env.SMTP_HOST) {
    console.log(`   📧 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
  }
};

// Pre-warm the transporter at startup so SMTP failures surface immediately
// in the boot logs rather than silently on the first user action.
const warmTransporter = () =>
  getTransporter().catch((err) => {
    console.error('✗ SMTP warmup failed:', err.message);
    if (process.env.NODE_ENV === 'production') process.exit(1);
  });

module.exports = sendEmail;
module.exports.warmTransporter = warmTransporter;
