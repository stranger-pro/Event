const { z } = require('zod');

const phoneRegex = /^[0-9+\-\s()]{7,20}$/;
const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

const registerSchema = z
  .object({
    name: z
      .string({ error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    email: z
      .string({ error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please enter a valid email address'),
    phone: z.string().trim().optional().default(''),
    password: z
      .string({ error: 'Password is required' })
      .regex(
        passwordRegex,
        'Password must be at least 8 characters and contain at least one letter and one number'
      ),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must be at most 1000 characters')
      .optional()
      .default(''),
    role: z.enum(['org', 'participant']).optional().default('org'),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'org') {
      if (!data.phone || !phoneRegex.test(data.phone)) {
        ctx.addIssue({
          code: 'custom',
          path: ['phone'],
          message: 'Please enter a valid phone number',
        });
      }
    } else if (data.phone && !phoneRegex.test(data.phone)) {
      ctx.addIssue({
        code: 'custom',
        path: ['phone'],
        message: 'Please enter a valid phone number',
      });
    }
  });

const loginSchema = z.object({
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address'),
  password: z
    .string({ error: 'Password is required' })
    .min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters')
    .max(100, 'Organization name must be at most 100 characters')
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, 'Please enter a valid phone number')
    .optional(),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must be at most 1000 characters')
    .optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
};
