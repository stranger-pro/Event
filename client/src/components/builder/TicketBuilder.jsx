import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Save, Ticket, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  createEventTicket,
  deleteEventTicket,
  fetchEventTickets,
  saveRegistrationSettings,
  updateEventTicket,
} from '../../api/eventApi';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  Input,
  Modal,
  Spinner,
} from '../ui';
import { getApiErrorMessage } from '../../utils/formatters';

function toDateTimeLocal(isoValue) {
  if (!isoValue) return '';
  const d = new Date(isoValue);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function TicketBuilder({ event, onEventUpdated, onTicketsChanged }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Registration settings state
  const [registrationStart, setRegistrationStart] = useState(() =>
    toDateTimeLocal(event?.registrationStart)
  );
  const [registrationEnd, setRegistrationEnd] = useState(() =>
    toDateTimeLocal(event?.registrationEnd)
  );
  const [maxRegistrations, setMaxRegistrations] = useState(
    event?.maxRegistrations ?? ''
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // Ticket modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState(null);
  const [ticketForm, setTicketForm] = useState({
    name: '',
    description: '',
    quantity: 50,
  });
  const [savingTicket, setSavingTicket] = useState(false);
  const [ticketToDelete, setTicketToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchEventTickets(event._id);
      const list = res.data.tickets || [];
      setTickets(list);
      if (onTicketsChanged) onTicketsChanged(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load ticket categories'));
    } finally {
      setLoading(false);
    }
  }, [event._id, onTicketsChanged]);

  useEffect(() => {
    if (event?._id) loadTickets();
  }, [event?._id, loadTickets]);

  function openAddModal() {
    setEditingTicket(null);
    setTicketForm({ name: '', description: '', quantity: 50 });
    setModalOpen(true);
  }

  function openEditModal(ticket) {
    setEditingTicket(ticket);
    setTicketForm({
      name: ticket.name,
      description: ticket.description || '',
      quantity: ticket.quantity,
    });
    setModalOpen(true);
  }

  async function handleSaveTicket(e) {
    e.preventDefault();
    if (!ticketForm.name.trim()) {
      toast.error('Ticket name is required');
      return;
    }

    setSavingTicket(true);
    try {
      const payload = {
        name: ticketForm.name.trim(),
        description: ticketForm.description.trim(),
        quantity: Number(ticketForm.quantity),
      };

      if (editingTicket) {
        await updateEventTicket(event._id, editingTicket._id, payload);
        toast.success('Ticket category updated');
      } else {
        await createEventTicket(event._id, { ...payload, order: tickets.length });
        toast.success('Ticket category added');
      }

      setModalOpen(false);
      loadTickets();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save ticket category'));
    } finally {
      setSavingTicket(false);
    }
  }

  async function handleDeleteTicket() {
    if (!ticketToDelete) return;
    setDeleting(true);
    try {
      await deleteEventTicket(event._id, ticketToDelete._id);
      toast.success('Ticket category deleted');
      setTicketToDelete(null);
      loadTickets();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete ticket category'));
    } finally {
      setDeleting(false);
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await saveRegistrationSettings(event._id, {
        registrationStart: registrationStart
          ? new Date(registrationStart).toISOString()
          : null,
        registrationEnd: registrationEnd
          ? new Date(registrationEnd).toISOString()
          : null,
        maxRegistrations:
          maxRegistrations === '' ? null : Number(maxRegistrations),
      });
      toast.success('Registration settings saved');
      if (onEventUpdated) onEventUpdated(res.data.event);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save settings'));
    } finally {
      setSavingSettings(false);
    }
  }

  const totalSeats = tickets.reduce((sum, t) => sum + t.quantity, 0);
  const totalRegistered = tickets.reduce((sum, t) => sum + (t.registeredCount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Seats Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">
            Ticket Categories
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{tickets.length}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">
            Total Category Capacity
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{totalSeats}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">
            Seats Booked / Remaining
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {totalRegistered} / {Math.max(0, totalSeats - totalRegistered)}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Ticket Categories */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Free Ticket Categories
            </h3>
            <Button size="sm" onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Ticket
            </Button>
          </div>

          {error && <ErrorMessage message={error} onRetry={loadTickets} />}

          {loading ? (
            <div className="py-8">
              <Spinner />
            </div>
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={Ticket}
              title="No ticket categories yet"
              description="Add at least one free ticket tier (e.g. General Pass or Student Pass) before publishing."
              action={
                <Button size="sm" onClick={openAddModal}>
                  Add First Ticket
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => {
                const remaining =
                  t.remaining ?? Math.max(0, t.quantity - (t.registeredCount || 0));
                return (
                  <div
                    key={t._id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{t.name}</p>
                      {t.description && (
                        <p className="text-xs text-slate-500">{t.description}</p>
                      )}
                      <p className="mt-1 text-xs font-medium text-slate-600">
                        Capacity: {t.quantity} • Booked: {t.registeredCount || 0} •
                        Remaining: {remaining}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(t)}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTicketToDelete(t)}
                        className="rounded p-1.5 text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Registration Window & Max Limit */}
        <Card>
          <h3 className="mb-4 text-base font-semibold text-slate-900">
            Registration Dates & Overall Limit
          </h3>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <Input
              label="Registration Start Date & Time (optional)"
              type="datetime-local"
              value={registrationStart}
              onChange={(e) => setRegistrationStart(e.target.value)}
            />
            <Input
              label="Registration End Date & Time (optional)"
              type="datetime-local"
              value={registrationEnd}
              onChange={(e) => setRegistrationEnd(e.target.value)}
              helperText="Must be on or before the event date"
            />
            <Input
              label="Max Overall Registrations (optional)"
              type="number"
              min="1"
              placeholder="Leave blank for sum of ticket quantities"
              value={maxRegistrations}
              onChange={(e) => setMaxRegistrations(e.target.value)}
            />
            <Button type="submit" loading={savingSettings}>
              <Save className="h-4 w-4" />
              Save Settings
            </Button>
          </form>
        </Card>
      </div>

      {/* Add/Edit Ticket Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTicket ? 'Edit Ticket Category' : 'Add Ticket Category'}
      >
        <form onSubmit={handleSaveTicket} className="space-y-4">
          <Input
            label="Category Name"
            placeholder="e.g. General Pass, Student Pass"
            value={ticketForm.name}
            onChange={(e) =>
              setTicketForm((p) => ({ ...p, name: e.target.value }))
            }
          />
          <Input
            label="Description (optional)"
            placeholder="What does this pass include?"
            value={ticketForm.description}
            onChange={(e) =>
              setTicketForm((p) => ({ ...p, description: e.target.value }))
            }
          />
          <Input
            label="Seat Quantity"
            type="number"
            min="1"
            value={ticketForm.quantity}
            onChange={(e) =>
              setTicketForm((p) => ({ ...p, quantity: e.target.value }))
            }
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={savingTicket}
            >
              Cancel
            </Button>
            <Button type="submit" loading={savingTicket}>
              {editingTicket ? 'Update Ticket' : 'Add Ticket'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(ticketToDelete)}
        onClose={() => setTicketToDelete(null)}
        onConfirm={handleDeleteTicket}
        loading={deleting}
        title="Delete Ticket Category"
        message={`Delete "${ticketToDelete?.name}"? Categories with existing registrations cannot be deleted.`}
        confirmText="Delete"
      />
    </div>
  );
}
