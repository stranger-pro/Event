import { useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, Input } from '../../components/ui';
import { getApiErrorMessage } from '../../utils/formatters';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const { login, isAuthenticated, organization } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const redirectParam = searchParams.get('redirect');
  const fromState = location.state?.from?.pathname;

  function getPostLoginPath(role) {
    if (redirectParam && redirectParam.startsWith('/')) return redirectParam;
    if (fromState && fromState.startsWith('/')) return fromState;
    if (role === 'admin') return '/admin';
    if (role === 'participant') return '/';
    return '/dashboard';
  }

  useEffect(() => {
    if (isAuthenticated && organization) {
      navigate(getPostLoginPath(organization.role), { replace: true });
    }
  }, [isAuthenticated, organization]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values) {
    try {
      const res = await login(values);
      toast.success('Welcome back!');
      navigate(getPostLoginPath(res.data?.organization?.role), {
        replace: true,
      });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Login failed'));
    }
  }

  const registerLink = redirectParam
    ? `/register?redirect=${encodeURIComponent(redirectParam)}`
    : '/register';

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link
            to="/"
            className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white"
          >
            <Sparkles className="h-6 w-6" />
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            Sign in to EventCraft
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Register for events or manage your organization dashboard
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="Enter your email"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" loading={isSubmitting} className="w-full">
              Sign In
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            New here?{' '}
            <Link
              to={registerLink}
              className="font-medium text-blue-600 hover:underline"
            >
              Create an account
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-slate-400">
            <Link to="/admin/login" className="hover:text-slate-600">
              Platform Admin Login
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
