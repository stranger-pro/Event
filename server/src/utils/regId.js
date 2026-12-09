const { nanoid } = require('nanoid');

// Build a readable unique registration ID like TECH-8K3M2Q
function generateRegistrationId(eventName) {
  const cleanPrefix = String(eventName || 'EVT')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4);

  const prefix = cleanPrefix || 'EVT';
  const suffix = nanoid(8)
    .replace(/[^a-zA-Z0-9]/g, 'X')
    .toUpperCase()
    .slice(0, 6)
    .padEnd(6, 'X');

  return `${prefix}-${suffix}`;
}

module.exports = {
  generateRegistrationId,
};
