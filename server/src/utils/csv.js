// Prevent CSV formula injection (=, +, -, @, tab, CR) and quote safely
function escapeCsvCell(value) {
  let str;
  if (value === null || value === undefined) {
    str = '';
  } else if (Array.isArray(value)) {
    str = value.join(', ');
  } else {
    str = String(value);
  }

  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  return `"${str.replace(/"/g, '""')}"`;
}

// Convert participant registrations and dynamic form fields into a CSV string
function buildParticipantsCsv(registrations, formFields = []) {
  const headers = [
    'Registration ID',
    'Ticket Category',
    'Registered At',
    'Status',
    ...formFields.map((field) => field.label),
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const reg of registrations) {
    const row = [
      reg.registrationId,
      reg.ticketCategory?.name || '',
      reg.createdAt ? new Date(reg.createdAt).toISOString() : '',
      reg.status,
      ...formFields.map((field) =>
        reg.data && reg.data[field.key] !== undefined ? reg.data[field.key] : ''
      ),
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  }

  return lines.join('\r\n');
}

module.exports = {
  escapeCsvCell,
  buildParticipantsCsv,
};
