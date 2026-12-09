const { z } = require('zod');

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

// Allow nested objects arriving as JSON strings in multipart/form-data
function parseJsonIfString(val) {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    try {
      return JSON.parse(trimmed);
    } catch {
      return val;
    }
  }
  return val;
}

const contactGroupSchema = z.preprocess(
  parseJsonIfString,
  z
    .object({
      name: z.string().trim().max(100).optional().default(''),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .email('Invalid email')
        .or(z.literal(''))
        .optional()
        .default(''),
      phone: z.string().trim().max(25).optional().default(''),
    })
    .optional()
);

const eventBaseFields = {
  name: z
    .string({ error: 'Event name is required' })
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(120, 'Event name must be at most 120 characters'),
  description: z
    .string()
    .trim()
    .max(5000, 'Description must be at most 5000 characters')
    .optional()
    .default(''),
  category: z
    .string()
    .trim()
    .max(60, 'Category must be at most 60 characters')
    .optional()
    .default('General'),
  date: z.coerce.date({ error: 'Please provide a valid event date' }),
  startTime: z
    .string()
    .trim()
    .regex(timeRegex, 'Start time must be in HH:mm format')
    .or(z.literal(''))
    .optional()
    .default(''),
  endTime: z
    .string()
    .trim()
    .regex(timeRegex, 'End time must be in HH:mm format')
    .or(z.literal(''))
    .optional()
    .default(''),
  mode: z.enum(['online', 'offline']).optional().default('offline'),
  venue: z
    .string()
    .trim()
    .max(300, 'Venue must be at most 300 characters')
    .optional()
    .default(''),
  organizer: contactGroupSchema,
  contact: contactGroupSchema,
  videoUrl: z
    .string()
    .trim()
    .url('Please enter a valid video URL')
    .or(z.literal(''))
    .optional()
    .default(''),
};

const createEventSchema = z
  .object(eventBaseFields)
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
      }
      return true;
    },
    {
      message: 'End time must be later than start time',
      path: ['endTime'],
    }
  );

const updateEventSchema = z
  .object({
    name: eventBaseFields.name.optional(),
    description: eventBaseFields.description.optional(),
    category: eventBaseFields.category.optional(),
    date: eventBaseFields.date.optional(),
    startTime: eventBaseFields.startTime.optional(),
    endTime: eventBaseFields.endTime.optional(),
    mode: eventBaseFields.mode.optional(),
    venue: eventBaseFields.venue.optional(),
    organizer: contactGroupSchema,
    contact: contactGroupSchema,
    videoUrl: eventBaseFields.videoUrl.optional(),
    slug: z
      .string()
      .trim()
      .min(2, 'Slug must be at least 2 characters')
      .max(120)
      .optional(),
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
      }
      return true;
    },
    {
      message: 'End time must be later than start time',
      path: ['endTime'],
    }
  );

module.exports = {
  createEventSchema,
  updateEventSchema,
};
