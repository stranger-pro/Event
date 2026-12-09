import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters')
    .max(100, 'Organization name must be at most 100 characters'),
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, 'Please enter a valid phone number'),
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
});

export default function RegisterPage() {
  const { register: registerOrg, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [logoError, setLogoError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      description: '',
    },
  });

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
    formData.append('name', values.name);
    formData.append('email', values.email);
    formData.append('phone', values.phone);
    formData.append('password', values.password);
    formData.append('description', values.description || '');
    if (logoFile) {
      formData.append('logo', logoFile);
    }

    try {
      await registerOrg(formData);
      toast.success('Organization registered!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed'));
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Create Organization Account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Launch your event landing pages and registration forms in minutes
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Logo upload + preview */}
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

            <Input
              label="Organization Name"
              placeholder="e.g. TechFest Committee"
              error={errors.name?.message}
              {...register('name')}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Email Address"
                type="email"
                placeholder="contact@org.com"
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label="Phone Number"
                placeholder="9876543210"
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

            <Textarea
              label="About Your Organization (optional)"
              placeholder="Briefly describe what your organization hosts..."
              rows={3}
              error={errors.description?.message}
              {...register('description')}
            />

            <Button type="submit" loading={isSubmitting} className="w-full">
              Create Account
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link
              to="/login"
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

