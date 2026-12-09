import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  Copy,
  Eye,
  ExternalLink,
  Lock,
  Rocket,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  cancelEventById,
  closeRegistrationsById,
  deleteEventById,
  fetchEventById,
  fetchLandingPage,
  publishEventById,
  unpublishEventById,
  updateEvent,
} from '../../api/eventApi';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorMessage,
  Modal,
  Spinner,
} from '../../components/ui';
import EventDetailsForm from '../../components/builder/EventDetailsForm';
import LandingPageBuilder from '../../components/builder/LandingPageBuilder';
import FormBuilder from '../../components/builder/FormBuilder';
import TicketBuilder from '../../components/builder/TicketBuilder';
import ParticipantsManager from '../../components/event/ParticipantsManager';
import TemplateRenderer from '../../templates/TemplateRenderer';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

const TABS = [
  { id: 'participants', label: 'Participants & Stats' },
  { id: 'details', label: 'Details & Media' },
  { id: 'landing', label: 'Landing Page Builder' },
  { id: 'form', label: 'Form Builder' },
  { id: 'tickets', label: 'Tickets & Dates' },
];

export default function ManageEventPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [landingPage, setLandingPage] = useState(null);
  const [activeTab, setActiveTab] = useState('participants');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [evRes, lpRes] = await Promise.all([
        fetchEventById(id),
        fetchLandingPage(id),
      ]);
      setEvent(evRes.data.event);
      setLandingPage(lpRes.data.landingPage);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load event'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  async function handleSaveDetails(formData) {
    setSavingDetails(true);
    try {
      const res = await updateEvent(id, formData);
      setEvent(res.data.event);
      toast.success('Event details updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update event'));
    } finally {
      setSavingDetails(false);
    }
  }

  async function handleStatusAction(actionFn, successMsg) {
    setActionLoading(true);
    try {
      const res = await actionFn(id);
      setEvent(res.data.event);
      toast.success(successMsg);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action failed'));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete() {
    setActionLoading(true);
    try {
      await deleteEventById(id);
      toast.success('Event deleted');
      navigate('/dashboard/events', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete event'));
      setActionLoading(false);
    }
  }

  function copyPublicLink() {
    const url = `${window.location.origin}/event/${event.slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Public link copied!');
  }

  if (loading) {
    return (
      <div className="py-16">
        <Spinner size="lg" label="Loading event workspace..." />
      </div>
    );
  }

  if (error) return <ErrorMessage message={error} onRetry={loadEvent} />;
  if (!event) return null;

  return (
    <div className="space-y-6">
      {/* Top Bar & Event Actions Menu */}
      <Card>
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/dashboard/events"
                className="text-sm font-medium text-slate-500 hover:text-slate-800"
              >
                <ArrowLeft className="inline h-4 w-4 mr-1" />
                My Events
              </Link>
              <span>/</span>
              <Badge status={event.status} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{event.name}</h1>
            <p className="text-xs text-slate-500">
              {formatDate(event.date)} • {event.registrationCount || 0} registered •
              Slug: <span className="font-mono">/event/{event.slug}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="h-4 w-4" />
              Preview
            </Button>
            <Button size="sm" variant="outline" onClick={copyPublicLink}>
              <Copy className="h-4 w-4" />
              Copy Link
            </Button>

            {event.status === 'published' ? (
              <>
                <Link to={`/event/${event.slug}`} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-4 w-4" />
                    Open Public
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={actionLoading}
                  onClick={() =>
                    handleStatusAction(unpublishEventById, 'Event unpublished')
                  }
                >
                  Unpublish
                </Button>
              </>
            ) : (
              event.status !== 'cancelled' && (
                <Button
                  size="sm"
                  loading={actionLoading}
                  onClick={() =>
                    handleStatusAction(publishEventById, 'Event published!')
                  }
                >
                  <Rocket className="h-4 w-4" />
                  Publish
                </Button>
              )
            )}

            {event.status === 'published' && (
              <Button
                size="sm"
                variant="outline"
                disabled={actionLoading}
                onClick={() =>
                  handleStatusAction(
                    closeRegistrationsById,
                    'Registrations closed'
                  )
                }
              >
                <Lock className="h-4 w-4" />
                Close Regs
              </Button>
            )}

            {event.status !== 'cancelled' && (
              <Button
                size="sm"
                variant="outline"
                className="text-amber-700 border-amber-300 hover:bg-amber-50"
                disabled={actionLoading}
                onClick={() =>
                  handleStatusAction(cancelEventById, 'Event cancelled')
                }
              >
                <Ban className="h-4 w-4" />
                Cancel Event
              </Button>
            )}

            <Button
              size="sm"
              variant="danger"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      </Card>

      {/* Builder Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'participants' && <ParticipantsManager event={event} />}

      {activeTab === 'details' && (
        <Card>
          <EventDetailsForm
            initialEvent={event}
            showMedia
            submitting={savingDetails}
            submitLabel="Save Changes"
            onSubmit={handleSaveDetails}
          />
        </Card>
      )}

      {activeTab === 'landing' && (
        <LandingPageBuilder
          event={event}
          onSaved={(lp) => setLandingPage(lp)}
        />
      )}

      {activeTab === 'form' && <FormBuilder eventId={event._id} />}

      {activeTab === 'tickets' && (
        <TicketBuilder
          event={event}
          onEventUpdated={(updated) => setEvent(updated)}
        />
      )}

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={actionLoading}
        title="Delete Event"
        message={`Delete "${event.name}" permanently? All landing page data, form fields, ticket tiers, and participant registrations will be removed.`}
        confirmText="Delete Event"
      />

      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Preview — ${event.name}`}
        maxWidth="max-w-5xl"
      >
        <div className="max-h-[75vh] overflow-y-auto rounded-lg border border-slate-200">
          <TemplateRenderer event={event} landingPage={landingPage} />
        </div>
      </Modal>
    </div>
  );
}
