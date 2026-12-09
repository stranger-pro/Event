import { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Search, Ticket, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  exportParticipantsCsvFile,
  fetchEventParticipants,
  fetchEventStats,
  fetchEventTickets,
} from '../../api/eventApi';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  Input,
  Modal,
  Select,
  Spinner,
} from '../ui';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

export default function ParticipantsManager({ event }) {
  const [stats, setStats] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [ticketFilter, setTicketFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadStatsAndTickets = useCallback(async () => {
    try {
      const [statsRes, ticketsRes] = await Promise.all([
        fetchEventStats(event._id),
        fetchEventTickets(event._id),
      ]);
      setStats(statsRes.data);
      setTickets(ticketsRes.data?.tickets || []);
    } catch {
      // Errors handled on participants fetch
    }
  }, [event._id]);

  const loadParticipants = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (ticketFilter) params.ticket = ticketFilter;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const res = await fetchEventParticipants(event._id, params);
      setParticipants(res.data?.participants || []);
      setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load participants'));
    } finally {
      setLoading(false);
    }
  }, [event._id, page, debouncedSearch, ticketFilter, fromDate, toDate]);

  useEffect(() => {
    loadStatsAndTickets();
  }, [loadStatsAndTickets]);

  useEffect(() => {
    loadParticipants();
  }, [loadParticipants]);

  async function handleExportCsv() {
    setExporting(true);
    try {
      const params = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (ticketFilter) params.ticket = ticketFilter;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const blob = await exportParticipantsCsvFile(event._id, params);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${event.slug}-participants.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV exported');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to export CSV'));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total Registrations
            </p>
            <Users className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {stats?.totalRegistrations ?? 0}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Seats Remaining</p>
            <Ticket className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {stats?.seatsRemaining ?? 0}
          </p>
        </Card>

        <Card>
          <p className="mb-2 text-sm font-medium text-slate-500">
            Per Ticket Category
          </p>
          {stats?.categories?.length ? (
            <div className="space-y-1 text-xs">
              {stats.categories.map((cat) => (
                <div key={cat.id} className="flex justify-between">
                  <span className="font-medium text-slate-700">{cat.name}</span>
                  <span className="text-slate-500">
                    {cat.registeredCount} / {cat.quantity} ({cat.remaining} left)
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No ticket tiers yet</p>
          )}
        </Card>
      </div>

      {/* Registrations Over Time Chart (Bonus) */}
      {stats?.registrationsOverTime?.length > 0 && (
        <Card>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Registrations Over Time
          </h3>
          <div className="flex items-end gap-3 overflow-x-auto pb-2" style={{ minHeight: '140px' }}>
            {(() => {
              const maxCount = Math.max(
                1,
                ...stats.registrationsOverTime.map((d) => d.count)
              );
              return stats.registrationsOverTime.map((point) => {
                const heightPct = Math.max(12, Math.round((point.count / maxCount) * 100));
                return (
                  <div
                    key={point.date}
                    className="flex min-w-14 flex-col items-center gap-1"
                  >
                    <span className="text-xs font-semibold text-slate-700">
                      {point.count}
                    </span>
                    <div className="flex h-24 w-8 items-end rounded bg-slate-100 p-0.5">
                      <div
                        className="w-full rounded bg-blue-600 transition-all"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {point.date.slice(5)}
                    </span>
                  </div>
                );
              });
            })()}
          </div>
        </Card>
      )}

      {/* Filters + Export */}
      <Card padding="p-4">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, phone, or ID..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <Select
            value={ticketFilter}
            onChange={(e) => {
              setTicketFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Tickets' },
              ...tickets.map((t) => ({ value: t._id, label: t.name })),
            ]}
          />

          <Input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
          />

          <div className="flex gap-2">
            <Input
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />
            <Button
              variant="outline"
              loading={exporting}
              onClick={handleExportCsv}
              className="shrink-0"
              title="Export CSV"
            >
              <Download className="h-4 w-4" />
              CSV
            </Button>
          </div>
        </div>
      </Card>

      {error && <ErrorMessage message={error} onRetry={loadParticipants} />}

      {/* Participants Table */}
      <Card padding="p-0" className="overflow-hidden">
        {loading ? (
          <div className="py-12">
            <Spinner size="lg" label="Loading participants..." />
          </div>
        ) : participants.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No participants found"
              description="Participants will appear here once visitors register for this event."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Reg ID</th>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Ticket</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participants.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700">
                        {p.registrationId}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {p.name || 'Participant'}
                        </p>
                        <p className="text-xs text-slate-500">{p.email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {p.phone || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="info">
                          {p.ticketCategory?.name || 'Ticket'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDate(p.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedParticipant(p)}
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.pages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
                <span className="text-slate-500">
                  Page {pagination.page} of {pagination.pages} ({pagination.total} total)
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= pagination.pages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Participant Detail Modal */}
      <Modal
        isOpen={Boolean(selectedParticipant)}
        onClose={() => setSelectedParticipant(null)}
        title={`Registration ${selectedParticipant?.registrationId || ''}`}
      >
        {selectedParticipant && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
              <div>
                <p className="text-xs text-slate-500">Ticket</p>
                <p className="font-semibold text-slate-900">
                  {selectedParticipant.ticketCategory?.name || 'Ticket'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Confirmation Email</p>
                <Badge
                  variant={selectedParticipant.emailSent ? 'success' : 'warning'}
                >
                  {selectedParticipant.emailSent ? 'Sent' : 'Not Sent'}
                </Badge>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase text-slate-500">
                Submitted Form Answers
              </h4>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {Object.entries(selectedParticipant.data || {}).map(
                  ([key, value]) => (
                    <div
                      key={key}
                      className="flex items-start justify-between gap-4 px-3 py-2"
                    >
                      <span className="font-medium capitalize text-slate-600">
                        {key.replace(/_/g, ' ')}
                      </span>
                      <span className="text-right text-slate-900">
                        {Array.isArray(value) ? value.join(', ') : String(value || '-')}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
