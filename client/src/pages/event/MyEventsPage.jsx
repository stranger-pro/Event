import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, ExternalLink, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteEventById, fetchMyEvents } from '../../api/eventApi';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  Select,
  Spinner,
} from '../../components/ui';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'unpublished', label: 'Unpublished' },
  { value: 'closed', label: 'Closed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function MyEventsPage() {
  const [events, setEvents] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [eventToDelete, setEventToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 50 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter) params.status = statusFilter;

      const res = await fetchMyEvents(params);
      setEvents(res.data?.events || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load events'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  async function handleConfirmDelete() {
    if (!eventToDelete) return;
    setDeleting(true);
    try {
      await deleteEventById(eventToDelete._id);
      toast.success('Event deleted');
      setEventToDelete(null);
      loadEvents();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete event'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Events</h1>
          <p className="text-sm text-slate-500">
            Search, filter, and manage all your organization events
          </p>
        </div>
        <Link to="/dashboard/events/new">
          <Button>
            <CalendarPlus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search events by name..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={STATUS_OPTIONS}
          />
        </div>
      </Card>

      {error && <ErrorMessage message={error} onRetry={loadEvents} />}

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading your events..." />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          title="No events found"
          description={
            debouncedSearch || statusFilter
              ? 'Try clearing your search or status filter.'
              : 'Create your first event to get started.'
          }
          action={
            !debouncedSearch &&
            !statusFilter && (
              <Link to="/dashboard/events/new">
                <Button size="sm">Create Event</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {events.map((ev) => (
            <Card key={ev._id} className="flex flex-col justify-between gap-4">
              <div>
                {ev.bannerUrl && (
                  <img
                    src={ev.bannerUrl}
                    alt={ev.name}
                    className="mb-3 h-32 w-full rounded-lg object-cover"
                  />
                )}
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {ev.logoUrl && (
                      <img
                        src={ev.logoUrl}
                        alt="Logo"
                        className="h-7 w-7 rounded border border-slate-200 object-cover"
                      />
                    )}
                    <Badge status={ev.status} />
                  </div>
                  <span className="text-xs capitalize text-slate-500">
                    {ev.mode}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {ev.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                  {ev.description || 'No description added yet.'}
                </p>
                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  <p>Date: {formatDate(ev.date)}</p>
                  <p>
                    Registrations: {ev.registrationCount || 0}
                    {ev.maxRegistrations ? ` / ${ev.maxRegistrations}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <Link to={`/dashboard/events/${ev._id}`}>
                    <Button size="sm" variant="outline">
                      Manage
                    </Button>
                  </Link>
                  {ev.status === 'published' && (
                    <Link
                      to={`/event/${ev.slug}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button size="sm" variant="ghost">
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => setEventToDelete(ev)}
                  aria-label={`Delete ${ev.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(eventToDelete)}
        onClose={() => setEventToDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Event"
        message={`Are you sure you want to delete "${eventToDelete?.name}"? All landing page settings, forms, tickets, and registrations will be removed.`}
        confirmText="Delete"
      />
    </div>
  );
}
