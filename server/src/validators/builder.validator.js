const { z } = require('zod');

const ALLOWED_TEMPLATES = ['classic', 'modern', 'minimal'];
const ALLOWED_FONTS = [
  'Inter',
  'Poppins',
  'Roboto',
  'Open Sans',
  'Montserrat',
  'Playfair Display',
  'Space Grotesk',
];
const ALLOWED_BUTTON_STYLES = ['rounded', 'pill', 'square'];
const ALLOWED_SECTION_TYPES = [
  'about',
  'schedule',
  'speakers',
  'sponsors',
  'venue',
  'faqs',
  'contact',
];
const ALLOWED_FIELD_TYPES = [
  'text',
  'textarea',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
  'file',
];

const hexColorRegex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
const slugKeyRegex = /^[a-z0-9_-]+$/;

// Remove <script> blocks and HTML tags from text fields to prevent XSS
function stripHtml(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim();
}

// Recursively sanitize strings inside nested objects and arrays
function sanitizeDeep(value) {
  if (typeof value === 'string') {
    return stripHtml(value);
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeDeep);
  }
  if (value && typeof value === 'object') {
    const cleaned = {};
    for (const [key, val] of Object.entries(value)) {
      cleaned[key] = sanitizeDeep(val);
    }
    return cleaned;
  }
  return value;
}

const sectionSchema = z.object({
  id: z.string().trim().min(1, 'Section id is required'),
  type: z.enum(ALLOWED_SECTION_TYPES, {
    error: 'Invalid section type',
  }),
  title: z.string().trim().max(120).optional().default(''),
  enabled: z.boolean().optional().default(true),
  order: z.number().int().min(0).optional(),
  content: z.any().optional().default({}),
});

const landingPageSchema = z
  .object({
    template: z
      .enum(ALLOWED_TEMPLATES, { error: 'Invalid landing page template' })
      .optional(),
    theme: z
      .object({
        primaryColor: z
          .string()
          .regex(hexColorRegex, 'primaryColor must be a valid hex color')
          .optional(),
        secondaryColor: z
          .string()
          .regex(hexColorRegex, 'secondaryColor must be a valid hex color')
          .optional(),
        backgroundColor: z
          .string()
          .regex(hexColorRegex, 'backgroundColor must be a valid hex color')
          .optional(),
        textColor: z
          .string()
          .regex(hexColorRegex, 'textColor must be a valid hex color')
          .optional(),
        fontFamily: z
          .enum(ALLOWED_FONTS, { error: 'Unsupported font family' })
          .optional(),
        buttonStyle: z
          .enum(ALLOWED_BUTTON_STYLES, { error: 'Invalid button style' })
          .optional(),
      })
      .optional(),
    heroHeading: z.string().trim().max(200).optional(),
    heroSubheading: z.string().trim().max(500).optional(),
    highlights: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
    sections: z.array(sectionSchema).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.sections) {
      const seenIds = new Set();
      data.sections.forEach((sec, idx) => {
        if (seenIds.has(sec.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['sections', idx, 'id'],
            message: `Duplicate section id: ${sec.id}`,
          });
        }
        seenIds.add(sec.id);
      });
    }
  });

const formFieldSchema = z
  .object({
    key: z
      .string()
      .trim()
      .regex(
        slugKeyRegex,
        'Field key must use lowercase letters, numbers, underscores, or hyphens'
      ),
    label: z.string().trim().min(1, 'Field label cannot be empty').max(120),
    type: z.enum(ALLOWED_FIELD_TYPES, { error: 'Invalid form field type' }),
    required: z.boolean().optional().default(false),
    placeholder: z.string().trim().max(200).optional().default(''),
    options: z.array(z.string().trim().min(1)).optional().default([]),
    validation: z
      .object({
        minLength: z.number().int().min(0).optional(),
        maxLength: z.number().int().min(1).optional(),
        min: z.number().optional(),
        max: z.number().optional(),
      })
      .optional()
      .default({}),
    order: z.number().int().min(0).optional(),
    isDefault: z.boolean().optional().default(false),
  })
  .superRefine((field, ctx) => {
    if (['dropdown', 'radio', 'checkbox'].includes(field.type)) {
      if (!field.options || field.options.length < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: `Field "${field.label}" (${field.type}) must have at least one option`,
        });
      }
    }

    const rules = field.validation || {};
    if (
      rules.minLength !== undefined &&
      rules.maxLength !== undefined &&
      rules.minLength > rules.maxLength
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['validation', 'minLength'],
        message: `Field "${field.label}" minLength cannot exceed maxLength`,
      });
    }

    if (rules.min !== undefined && rules.max !== undefined && rules.min > rules.max) {
      ctx.addIssue({
        code: 'custom',
        path: ['validation', 'min'],
        message: `Field "${field.label}" min cannot exceed max`,
      });
    }
  });

const formBuilderSchema = z
  .object({
    fields: z
      .array(formFieldSchema)
      .min(1, 'Registration form must have at least one field'),
  })
  .superRefine((data, ctx) => {
    const seenKeys = new Set();
    let hasMandatoryEmail = false;

    data.fields.forEach((field, idx) => {
      if (seenKeys.has(field.key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['fields', idx, 'key'],
          message: `Duplicate field key: ${field.key}`,
        });
      }
      seenKeys.add(field.key);

      if (field.key === 'email' && field.type === 'email' && field.required) {
        hasMandatoryEmail = true;
      }
    });

    if (!hasMandatoryEmail) {
      ctx.addIssue({
        code: 'custom',
        path: ['fields'],
        message:
          'The required email field (key: "email", type: "email") is mandatory and cannot be removed or made optional',
      });
    }
  });

const createTicketSchema = z.object({
  name: z
    .string({ error: 'Ticket name is required' })
    .trim()
    .min(1, 'Ticket name is required')
    .max(100, 'Ticket name must be at most 100 characters'),
  description: z.string().trim().max(500).optional().default(''),
  quantity: z.coerce
    .number({ error: 'Quantity is required' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1'),
  order: z.coerce.number().int().min(0).optional().default(0),
});

const updateTicketSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ticket name cannot be empty')
    .max(100)
    .optional(),
  description: z.string().trim().max(500).optional(),
  quantity: z.coerce
    .number()
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1')
    .optional(),
  order: z.coerce.number().int().min(0).optional(),
});

const optionalNullableDate = z.preprocess(
  (val) => (val === '' ? null : val),
  z.union([z.null(), z.coerce.date({ error: 'Please provide a valid date' })]).optional()
);

const optionalNullablePositiveInt = z.preprocess(
  (val) => (val === '' ? null : val),
  z
    .union([
      z.null(),
      z.coerce
        .number()
        .int('Max registrations must be a whole number')
        .min(1, 'Max registrations must be at least 1'),
    ])
    .optional()
);

const registrationSettingsSchema = z
  .object({
    registrationStart: optionalNullableDate,
    registrationEnd: optionalNullableDate,
    maxRegistrations: optionalNullablePositiveInt,
  })
  .refine(
    (data) => {
      if (data.registrationStart && data.registrationEnd) {
        return data.registrationStart < data.registrationEnd;
      }
      return true;
    },
    {
      message: 'Registration start date must be before registration end date',
      path: ['registrationEnd'],
    }
  );

module.exports = {
  ALLOWED_TEMPLATES,
  ALLOWED_FONTS,
  ALLOWED_BUTTON_STYLES,
  ALLOWED_SECTION_TYPES,
  ALLOWED_FIELD_TYPES,
  stripHtml,
  sanitizeDeep,
  landingPageSchema,
  formBuilderSchema,
  createTicketSchema,
  updateTicketSchema,
  registrationSettingsSchema,
};
