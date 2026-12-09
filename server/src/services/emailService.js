const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { getTransporter } = require('../config/mailer');

const templatePath = path.resolve(__dirname, '../templates/confirmation.html');
const confirmationTemplate = fs.readFileSync(templatePath, 'utf8');

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatEventDate(date) {
  if (!date) return 'TBA';
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Send registration confirmation email with attached QR ticket; never throws
async function sendConfirmation({
  to,
  participantName,
  event,
  ticketName,
  registrationId,
}) {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn('SMTP credentials missing. Skipping confirmation email for:', registrationId);
    return false;
  }

  const timeRange =
    event.startTime && event.endTime
      ? `${event.startTime} - ${event.endTime}`
      : event.startTime || 'TBA';

  const replacements = {
    '{{participantName}}': escapeHtml(participantName || 'Participant'),
    '{{eventName}}': escapeHtml(event.name),
    '{{eventDate}}': escapeHtml(formatEventDate(event.date)),
    '{{eventTime}}': escapeHtml(timeRange),
    '{{eventVenue}}': escapeHtml(event.venue || (event.mode === 'online' ? 'Online Event' : 'TBA')),
    '{{ticketName}}': escapeHtml(ticketName),
    '{{registrationId}}': escapeHtml(registrationId),
  };

  let html = confirmationTemplate;
  for (const [token, value] of Object.entries(replacements)) {
    html = html.split(token).join(value);
  }

  try {
    const qrPayload = JSON.stringify({
      registrationId,
      event: event.slug || event.name,
      ticket: ticketName,
    });
    const qrBuffer = await QRCode.toBuffer(qrPayload, { width: 220, margin: 1 });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to,
      subject: `Registration Confirmed: ${event.name} (${registrationId})`,
      html,
      attachments: [
        {
          filename: `${registrationId}-ticket.png`,
          content: qrBuffer,
          cid: 'ticketqr',
        },
      ],
    });
    return true;
  } catch (err) {
    console.error(`Failed to send confirmation email (${registrationId}):`, err.message);
    return false;
  }
}

module.exports = {
  sendConfirmation,
};
