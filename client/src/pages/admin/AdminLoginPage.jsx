import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { loginAdmin } from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, Input } from '../../components/ui';
import { getApiErrorMessage } from '../../utils/formatters';

export default function AdminLoginPage() {
  const { organization, isAuthenticated, setSession } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && organization?.role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, organization, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Email and password are required');
      return;
    }

    setLoading(true);
    try {
      const res = await loginAdmin({ email: email.trim(), password });
      setSession(res.data.token, res.data.admin);
      toast.success('Admin signed in');
      navigate('/admin', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Admin login failed'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Portal</h1>
          <p className="mt-1 text-sm text-slate-500">
            Platform moderation & overview
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Admin Email"
              type="email"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" loading={loading} className="w-full">
              Sign In as Admin
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            <Link to="/login" className="font-medium text-blue-600 hover:underline">
              Back to Organization Login
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
