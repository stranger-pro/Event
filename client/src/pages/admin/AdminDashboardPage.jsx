import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchAdminEvents,
  fetchAdminOrganizations,
  fetchAdminStats,
  toggleAdminEventTakedown,
  toggleAdminOrgStatus,
} from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import {
  Badge,
  Button,
  Card,
  ErrorMessage,
  Spinner,
} from '../../components/ui';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const { organization, isAuthenticated, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [orgs, setOrgs] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, orgsRes, eventsRes] = await Promise.all([
        fetchAdminStats(),
        fetchAdminOrganizations({ limit: 50 }),
        fetchAdminEvents({ limit: 50 }),
      ]);
      setStats(statsRes.data);
      setOrgs(orgsRes.data?.organizations || []);
      setEvents(eventsRes.data?.events || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && organization?.role === 'admin') {
      loadAll();
    }
  }, [isAuthenticated, organization, loadAll]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated || organization?.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleToggleOrg(org) {
    try {
      await toggleAdminOrgStatus(org._id, !org.isActive);
      toast.success(
        `${org.name} ${org.isActive ? 'deactivated' : 'activated'}`
      );
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update organization'));
    }
  }

  async function handleToggleTakedown(ev) {
    try {
      await toggleAdminEventTakedown(ev._id, !ev.isTakenDown);
      toast.success(
        `${ev.name} ${ev.isTakenDown ? 'restored' : 'taken down'}`
      );
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update event'));
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-slate-900" />
            <h1 className="text-lg font-bold text-slate-900">
              EventCraft Admin Panel
            </h1>
          </div>
          <Button size="sm" variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-6">
        {error && <ErrorMessage message={error} onRetry={loadAll} />}

        {loading ? (
          <div className="py-16">
            <Spinner size="lg" label="Loading platform overview..." />
          </div>
        ) : (
          <>
            {/* Platform Totals */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <p className="text-xs font-medium uppercase text-slate-500">
                  Organizations
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {stats?.totalOrganizations ?? 0}
                </p>
                <p className="text-xs text-slate-500">
                  {stats?.activeOrganizations ?? 0} active
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium uppercase text-slate-500">
                  Total Events
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {stats?.totalEvents ?? 0}
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium uppercase text-slate-500">
                  Live Published
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {stats?.publishedEvents ?? 0}
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium uppercase text-slate-500">
                  Total Registrations
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {stats?.totalRegistrations ?? 0}
                </p>
              </Card>
            </div>

            {/* Organizations Table */}
            <Card>
              <h2 className="mb-4 text-base font-semibold text-slate-900">
                Organizations ({orgs.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orgs.map((org) => (
                      <tr key={org._id}>
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          {org.name}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{org.email}</td>
                        <td className="py-3 pr-4">
                          <Badge variant={org.isActive ? 'success' : 'danger'}>
                            {org.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            variant={org.isActive ? 'danger' : 'outline'}
                            onClick={() => handleToggleOrg(org)}
                          >
                            {org.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* All Events Table */}
            <Card>
              <h2 className="mb-4 text-base font-semibold text-slate-900">
                All Events ({events.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-4">Event</th>
                      <th className="py-2 pr-4">Organization</th>
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Moderation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {events.map((ev) => (
                      <tr key={ev._id}>
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          {ev.name}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">
                          {ev.organization?.name || 'Org'}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-500">
                          {formatDate(ev.date)}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-1.5">
                            <Badge status={ev.status} />
                            {ev.isTakenDown && (
                              <Badge variant="danger">Taken Down</Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            variant={ev.isTakenDown ? 'outline' : 'danger'}
                            onClick={() => handleToggleTakedown(ev)}
                          >
                            {ev.isTakenDown ? 'Restore' : 'Take Down'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
