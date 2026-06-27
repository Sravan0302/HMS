const nodemailer = require('nodemailer');

const getTransporter = () => {
  if (process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10),
      secure: parseInt(process.env.SMTP_PORT, 10) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    console.log('SMTP credentials missing in .env. Email notifications will run in MOCK mode (logged to console).');
    return {
      sendMail: async (mailOptions) => {
        console.log('\n--- MOCK EMAIL ---');
        console.log(`From:    ${mailOptions.from || 'no-reply@hms.com'}`);
        console.log(`To:      ${mailOptions.to}`);
        console.log(`Subject: ${mailOptions.subject}`);
        console.log(`Message:\n${mailOptions.text || mailOptions.html}`);
        console.log('------------------\n');
        return { messageId: `mock-email-${Date.now()}` };
      }
    };
  }
};

module.exports = getTransporter;
