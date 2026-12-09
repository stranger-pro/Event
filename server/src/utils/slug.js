const slugify = require('slugify');
const { nanoid } = require('nanoid');
const Event = require('../models/Event');

// Generate a unique, readable slug for an event
async function generateUniqueSlug(name, excludeEventId = null) {
  const baseSlug = slugify(name || 'event', { lower: true, strict: true }) || 'event';
  let candidate = baseSlug;

  while (true) {
    const query = { slug: candidate };
    if (excludeEventId) {
      query._id = { $ne: excludeEventId };
    }

    const existing = await Event.findOne(query).select('_id').lean();
    if (!existing) {
      return candidate;
    }

    const shortId = nanoid(4)
      .replace(/[^a-zA-Z0-9]/g, 'x')
      .toLowerCase();
    candidate = `${baseSlug}-${shortId}`;
  }
}

module.exports = {
  generateUniqueSlug,
};
