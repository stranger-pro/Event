import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Users,
} from 'lucide-react';
import {
  fetchDashboardEvents,
  fetchDashboardStats,
  fetchRecentRegistrations,
} from '../../api/dashboardApi';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorMessage,
} from '../../components/ui';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

function StatSkeleton() {
  return (
    <Card className="animate-pulse">
      <div className="h-4 w-24 rounded bg-slate-200" />
      <div className="mt-3 h-8 w-16 rounded bg-slate-200" />
    </Card>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [past, setPast] = useState([]);
  const [recentRegistrations, setRecentRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, eventsRes, regRes] = await Promise.all([
        fetchDashboardStats(),
        fetchDashboardEvents(),
        fetchRecentRegistrations(),
      ]);

      setStats(statsRes.data);
      setUpcoming(eventsRes.data?.upcoming || []);
      setPast(eventsRes.data?.past || []);
      setRecentRegistrations(regRes.data?.registrations || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (error) {
    return <ErrorMessage message={error} onRetry={loadDashboard} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">
            Overview of your events and recent participant registrations
          </p>
        </div>
        <Link to="/dashboard/events/new">
          <Button>
            <CalendarPlus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {loading ? (
          <>
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
          </>
        ) : (
          <>
            <Card>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Total Events</p>
                <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                  <Calendar className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {stats?.totalEvents ?? 0}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Active Published Events
                </p>
                <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                  <Activity className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {stats?.activeEvents ?? 0}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Total Registrations
                </p>
                <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                  <Users className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {stats?.totalRegistrations ?? 0}
              </p>
            </Card>
          </>
        )}
      </div>

      {/* Upcoming & Past Events */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Upcoming Events
            </h2>
            <Link
              to="/dashboard/events"
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="animate-pulse space-y-3">
              <div className="h-14 rounded-lg bg-slate-100" />
              <div className="h-14 rounded-lg bg-slate-100" />
            </div>
          ) : upcoming.length === 0 ? (
            <EmptyState
              title="No upcoming events"
              description="Create your first event to start building its landing page and registration form."
              action={
                <Link to="/dashboard/events/new">
                  <Button size="sm">Create Event</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {upcoming.slice(0, 5).map((ev) => (
                <Link
                  key={ev._id}
                  to={`/dashboard/events/${ev._id}`}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {ev.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(ev.date)} • {ev.registrationCount || 0} registered
                    </p>
                  </div>
                  <Badge status={ev.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Past Events
            </h2>
          </div>

          {loading ? (
            <div className="animate-pulse space-y-3">
              <div className="h-14 rounded-lg bg-slate-100" />
              <div className="h-14 rounded-lg bg-slate-100" />
            </div>
          ) : past.length === 0 ? (
            <EmptyState
              title="No past events"
              description="Completed events will appear here after their event date."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {past.slice(0, 5).map((ev) => (
                <Link
                  key={ev._id}
                  to={`/dashboard/events/${ev._id}`}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {ev.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(ev.date)} • {ev.registrationCount || 0} registered
                    </p>
                  </div>
                  <Badge status={ev.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Registrations */}
      <Card>
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          Recent Registrations
        </h2>

        {loading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-10 rounded bg-slate-100" />
            <div className="h-10 rounded bg-slate-100" />
            <div className="h-10 rounded bg-slate-100" />
          </div>
        ) : recentRegistrations.length === 0 ? (
          <EmptyState
            title="No registrations yet"
            description="Once visitors register for your published events, their latest bookings will show up here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Reg ID</th>
                  <th className="py-2.5 pr-4">Participant</th>
                  <th className="py-2.5 pr-4">Event</th>
                  <th className="py-2.5 pr-4">Ticket</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentRegistrations.map((reg) => (
                  <tr key={reg._id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-blue-700">
                      {reg.registrationId}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900">
                        {reg.name || 'Participant'}
                      </p>
                      <p className="text-xs text-slate-500">{reg.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-700">
                      {reg.event?.name || 'Event'}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant="info">
                        {reg.ticketCategory?.name || 'Ticket'}
                      </Badge>
                    </td>
                    <td className="py-3 text-xs text-slate-500">
                      {formatDate(reg.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
