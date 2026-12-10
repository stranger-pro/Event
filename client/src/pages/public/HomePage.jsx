import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Search } from 'lucide-react';
import { fetchPublicEvents } from '../../api/publicApi';
import PublicNavbar from '../../components/layout/PublicNavbar';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  Spinner,
} from '../../components/ui';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

const CATEGORIES = [
  'All',
  'Technology',
  'Workshop',
  'Conference',
  'Hackathon',
  'Cultural',
  'Sports',
  'General',
];

const STATE_BADGES = {
  open: { label: 'Open', variant: 'success' },
  not_started: { label: 'Opening Soon', variant: 'warning' },
  closed: { label: 'Closed', variant: 'danger' },
  sold_out: { label: 'Sold Out', variant: 'danger' },
};

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      const params = { limit: 24 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (category && category !== 'All') params.category = category;

      const res = await fetchPublicEvents(params);
      setEvents(res.data?.events || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load events'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-yellow-400 to-yellow-600 px-4 py-14 text-white sm:px-6">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            Discover & Join Upcoming Events
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-blue-100 sm:text-lg">
            Browse workshops, hackathons, conferences, and campus fests. Explore
            event schedules and book your free pass in seconds.
          </p>

          <div className="mx-auto mt-7 max-w-xl">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search events by title, topic, or venue..."
                className="w-full rounded-xl border-0 bg-white py-3.5 pr-4 pl-12 text-sm text-slate-900 placeholder-slate-400 shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${category === cat
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {error && <ErrorMessage message={error} onRetry={loadEvents} />}

        {loading ? (
          <div className="py-20">
            <Spinner size="lg" label="Loading events..." />
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            title="No published events found"
            description={
              debouncedSearch || category !== 'All'
                ? 'Try clearing your search or choosing another category.'
                : 'Published events will appear here as soon as organizers launch them.'
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => {
              const badge = STATE_BADGES[ev.registrationState] || STATE_BADGES.open;
              return (
                <Link
                  key={ev.id}
                  to={`/event/${ev.slug}`}
                  className="group block"
                >
                  <Card
                    padding="p-0"
                    className="flex h-full flex-col overflow-hidden transition-shadow group-hover:shadow-md"
                  >
                    {ev.bannerUrl ? (
                      <img
                        src={ev.bannerUrl}
                        alt={ev.name}
                        className="h-44 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-blue-500 to-indigo-600 px-4 text-center text-white">
                        <span className="text-lg font-bold">{ev.name}</span>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {ev.category || 'Event'}
                          </span>
                          {ev.userRegistrationId ? (
                            <Badge variant="success">Already Booked</Badge>
                          ) : (
                            <Badge variant={badge.variant}>{badge.label}</Badge>
                          )}
                        </div>

                        <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600">
                          {ev.name}
                        </h2>

                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                          {ev.description || 'Click to view schedule, speakers, and tickets.'}
                        </p>

                        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                          <p className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            <span>
                              {formatDate(ev.date)}
                              {ev.startTime ? ` • ${ev.startTime}` : ''}
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            <span className="truncate">
                              {ev.venue || (ev.mode === 'online' ? 'Online Event' : 'Venue TBA')}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        <div className="flex min-w-0 items-center gap-2">
                          {ev.organization?.logoUrl && (
                            <img
                              src={ev.organization.logoUrl}
                              alt={ev.organization.name}
                              className="h-6 w-6 rounded-full object-cover"
                            />
                          )}
                          <span className="truncate text-xs font-medium text-slate-500">
                            {ev.organization?.name}
                          </span>
                        </div>
                        <Button size="sm" variant="outline">
                          {ev.userRegistrationId ? 'Ticket Details' : 'View Event'}
                        </Button>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

