import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { ImagePlus, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, Input, Textarea } from '../../components/ui';
import { getApiErrorMessage } from '../../utils/formatters';

const phoneRegex = /^[0-9+\-\s()]{7,20}$/;
const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

const registerSchema = z
  .object({
    role: z.enum(['org', 'participant']),
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    phone: z.string().trim().optional().default(''),
    password: z
      .string()
      .regex(
        passwordRegex,
        'Password must be at least 8 characters and include a letter and a number'
      ),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must be at most 1000 characters')
      .optional(),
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

export default function RegisterPage() {
  const { register: registerOrg, isAuthenticated, organization } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');

  const defaultRole =
    redirectParam && redirectParam.startsWith('/event/')
      ? 'participant'
      : 'org';

  const [role, setRole] = useState(defaultRole);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [logoError, setLogoError] = useState('');

  useEffect(() => {
    if (isAuthenticated && organization) {
      if (redirectParam && redirectParam.startsWith('/')) {
        navigate(redirectParam, { replace: true });
      } else {
        navigate(organization.role === 'participant' ? '/' : '/dashboard', {
          replace: true,
        });
      }
    }
  }, [isAuthenticated, organization, redirectParam, navigate]);

  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: defaultRole,
      name: '',
      email: '',
      phone: '',
      password: '',
      description: '',
    },
  });

  function switchRole(nextRole) {
    setRole(nextRole);
    setValue('role', nextRole);
  }

  function handleLogoChange(e) {
    const file = e.target.files?.[0];
    setLogoError('');

    if (!file) {
      setLogoFile(null);
      setLogoPreview('');
      return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setLogoError('Only JPEG, PNG, and WebP images are allowed');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setLogoError('Logo must be smaller than 5 MB');
      return;
    }

    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  async function onSubmit(values) {
    if (logoError) return;

    const formData = new FormData();
    formData.append('role', values.role);
    formData.append('name', values.name);
    formData.append('email', values.email);
    formData.append('phone', values.phone || '');
    formData.append('password', values.password);
    formData.append('description', values.description || '');
    if (values.role === 'org' && logoFile) {
      formData.append('logo', logoFile);
    }

    try {
      await registerOrg(formData);
      toast.success('Account created!');
      if (redirectParam && redirectParam.startsWith('/')) {
        navigate(redirectParam, { replace: true });
      } else {
        navigate(values.role === 'participant' ? '/' : '/dashboard', {
          replace: true,
        });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed'));
    }
  }

  const loginLink = redirectParam
    ? `/login?redirect=${encodeURIComponent(redirectParam)}`
    : '/login';

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 text-center">
          <Link
            to="/"
            className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white"
          >
            <Sparkles className="h-6 w-6" />
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            Create Your Account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign up as an attendee to register for events, or as an organizer to host events
          </p>
        </div>

        <Card>
          {/* Role Switch */}
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => switchRole('participant')}
              className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition-colors sm:text-sm ${role === 'participant'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Attendee (Join Events)
            </button>
            <button
              type="button"
              onClick={() => switchRole('org')}
              className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition-colors sm:text-sm ${role === 'org'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Organizer (Host Events)
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <input type="hidden" {...register('role')} />

            {role === 'org' && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Organization Logo (optional)
                </label>
                <div className="flex items-center gap-4">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Logo preview"
                      className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                      <ImagePlus className="h-6 w-6" />
                    </div>
                  )}
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleLogoChange}
                      className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      JPEG, PNG, or WebP up to 5 MB
                    </p>
                    {logoError && (
                      <p className="mt-1 text-xs text-red-600">{logoError}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <Input
              label={role === 'org' ? 'Organization Name' : 'Full Name'}
              placeholder={
                role === 'org' ? 'Enter organization name' : 'Enter your full name'
              }
              error={errors.name?.message}
              {...register('name')}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Email Address"
                type="email"
                placeholder="Enter your email"
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label={role === 'org' ? 'Phone Number' : 'Phone '}
                placeholder="Enter phone number"
                error={errors.phone?.message}
                {...register('phone')}
              />
            </div>

            <Input
              label="Password"
              type="password"
              placeholder="Min 8 chars with letter & number"
              error={errors.password?.message}
              {...register('password')}
            />

            {role === 'org' && (
              <Textarea
                label="About Your Organization (optional)"
                placeholder="Briefly describe what your organization hosts..."
                rows={3}
                error={errors.description?.message}
                {...register('description')}
              />
            )}

            <Button type="submit" loading={isSubmitting} className="w-full">
              Create Account
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link
              to={loginLink}
              className="font-medium text-blue-600 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
