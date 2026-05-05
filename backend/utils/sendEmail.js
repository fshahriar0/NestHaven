const nodemailer = require('nodemailer');

const sendEmail = async ({ to, subject, html }) => {
  let transporter;

  if (process.env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host:   process.env.SMTP_HOST,
      port:   Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_PORT === '465',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  } else {
    // Dev fallback: Ethereal captures emails; preview URL is logged to console
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host:   'smtp.ethereal.email',
      port:   587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  }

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
