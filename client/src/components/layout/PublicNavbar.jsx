import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui';

export default function PublicNavbar() {
  const { isAuthenticated, organization, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectQuery =
    location.pathname && location.pathname !== '/'
      ? `?redirect=${encodeURIComponent(location.pathname)}`
      : '';

  async function handleLogout() {
    await logout();
    toast.success('Logged out');
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold text-slate-900">EventCraft</span>
        </Link>

        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              {organization?.role === 'admin' ? (
                <Link to="/admin">
                  <Button size="sm" variant="outline">
                    Admin Panel
                  </Button>
                </Link>
              ) : organization?.role === 'org' ? (
                <Link to="/dashboard">
                  <Button size="sm" variant="outline">
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <span className="hidden text-sm font-medium text-slate-700 sm:inline">
                  Hi, {organization?.name}
                </span>
              )}

              <Button size="sm" variant="ghost" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </>
          ) : (
            <>
              <Link to={`/login${redirectQuery}`}>
                <Button size="sm" variant="outline">
                  Login
                </Button>
              </Link>
              <Link to={`/register${redirectQuery}`}>
                <Button size="sm">Sign Up</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

