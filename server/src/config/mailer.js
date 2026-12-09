const nodemailer = require('nodemailer');

let cachedTransporter = null;

function isMailerConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

// Create and reuse Nodemailer SMTP transporter when credentials exist
function getTransporter() {
  if (!isMailerConfigured()) {
    return null;
  }

  if (!cachedTransporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return cachedTransporter;
}

module.exports = {
  getTransporter,
  isMailerConfigured,
};
