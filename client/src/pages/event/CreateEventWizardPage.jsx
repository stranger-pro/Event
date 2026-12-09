import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Eye,
  Rocket,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  createEvent,
  fetchEventTickets,
  fetchLandingPage,
  publishEventById,
  updateEvent,
} from '../../api/eventApi';
import { Badge, Button, Card, Modal } from '../../components/ui';
import EventDetailsForm from '../../components/builder/EventDetailsForm';
import LandingPageBuilder from '../../components/builder/LandingPageBuilder';
import FormBuilder from '../../components/builder/FormBuilder';
import TicketBuilder from '../../components/builder/TicketBuilder';
import TemplateRenderer from '../../templates/TemplateRenderer';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

const STEPS = [
  { id: 1, label: 'Basic Details' },
  { id: 2, label: 'Media' },
  { id: 3, label: 'Landing Page' },
  { id: 4, label: 'Registration Form' },
  { id: 5, label: 'Tickets & Dates' },
  { id: 6, label: 'Review & Publish' },
];

export default function CreateEventWizardPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [landingPreviewData, setLandingPreviewData] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  async function handleStep1Submit(formData) {
    setSaving(true);
    try {
      const res = event?._id
        ? await updateEvent(event._id, formData)
        : await createEvent(formData);
      setEvent(res.data.event);
      toast.success(event?._id ? 'Details updated' : 'Draft event created!');
      setStep(2);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save event details'));
    } finally {
      setSaving(false);
    }
  }

  async function handleMediaSubmit(formData) {
    setSaving(true);
    try {
      // Only call PUT if files were attached
      const hasFiles = formData.has('banner') || formData.has('logo');
      if (hasFiles) {
        const res = await updateEvent(event._id, formData);
        setEvent(res.data.event);
        toast.success('Event media uploaded');
      }
      setStep(3);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to upload media'));
    } finally {
      setSaving(false);
    }
  }

  async function goToReview() {
    setStep(6);
    try {
      const [tRes, lRes] = await Promise.all([
        fetchEventTickets(event._id),
        fetchLandingPage(event._id),
      ]);
      setTickets(tRes.data.tickets || []);
      setLandingPreviewData(lRes.data.landingPage);
    } catch {
      // Review screen still shows checklist
    }
  }

  async function handlePublish() {
    setPublishing(true);
    try {
      const res = await publishEventById(event._id);
      setEvent(res.data.event);
      toast.success('Event published!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Cannot publish event yet'));
    } finally {
      setPublishing(false);
    }
  }

  function copyPublicUrl() {
    if (!event?.slug) return;
    const url = `${window.location.origin}/event/${event.slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Public link copied!');
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Create New Event
          </h1>
          <p className="text-sm text-slate-500">
            Step {step} of {STEPS.length}: {STEPS[step - 1].label}
          </p>
        </div>
        {event && (
          <div className="flex items-center gap-2">
            <Badge status={event.status} />
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/dashboard/events/${event._id}`)}
            >
              Save as Draft & Exit
            </Button>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <Card padding="p-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {STEPS.map((s) => {
            const active = step === s.id;
            const completed = step > s.id;
            const clickable = Boolean(event?._id) || s.id === 1;

            return (
              <button
                key={s.id}
                type="button"
                disabled={!clickable}
                onClick={() => {
                  if (!clickable) return;
                  if (s.id === 6) goToReview();
                  else setStep(s.id);
                }}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : completed
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                } ${clickable ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">
                  {s.id}
                </span>
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Step Content */}
      {step === 1 && (
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            1. Basic Event Details
          </h2>
          <EventDetailsForm
            initialEvent={event}
            submitting={saving}
            submitLabel={event ? 'Update & Next' : 'Create Draft & Next'}
            onSubmit={handleStep1Submit}
          />
        </Card>
      )}

      {step === 2 && event && (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            2. Event Media (Banner & Logo)
          </h2>
          <EventDetailsForm
            initialEvent={event}
            mediaOnly
            submitting={saving}
            submitLabel="Save Media & Next"
            onSubmit={handleMediaSubmit}
          />
          <div className="flex justify-between border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button variant="secondary" onClick={() => setStep(3)}>
              Skip / Next
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && event && (
        <div className="space-y-4">
          <LandingPageBuilder
            event={event}
            onSaved={(lp) => setLandingPreviewData(lp)}
          />
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button onClick={() => setStep(4)}>Next: Registration Form</Button>
          </div>
        </div>
      )}

      {step === 4 && event && (
        <div className="space-y-4">
          <FormBuilder eventId={event._id} />
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(3)}>
              Back
            </Button>
            <Button onClick={() => setStep(5)}>Next: Tickets & Dates</Button>
          </div>
        </div>
      )}

      {step === 5 && event && (
        <div className="space-y-4">
          <TicketBuilder
            event={event}
            onEventUpdated={(updated) => setEvent(updated)}
            onTicketsChanged={(list) => setTickets(list)}
          />
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(4)}>
              Back
            </Button>
            <Button onClick={goToReview}>Next: Review & Publish</Button>
          </div>
        </div>
      )}

      {step === 6 && event && (
        <Card className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                6. Review & Publish
              </h2>
              <p className="text-sm text-slate-500">
                Verify your event checklist before publishing the public page.
              </p>
            </div>
            <Button variant="outline" onClick={() => setPreviewOpen(true)}>
              <Eye className="h-4 w-4" />
              Preview Page
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
              <p className="font-semibold text-slate-900">{event.name}</p>
              <p className="text-slate-600">Date: {formatDate(event.date)}</p>
              <p className="text-slate-600">
                Mode: {event.mode} • {event.venue || 'Venue TBA'}
              </p>
              <p className="font-mono text-xs text-slate-500">
                Slug: /event/{event.slug}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
              <p className="font-semibold text-slate-900">Publish Readiness</p>
              <p className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Event name & date configured
              </p>
              <p className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Landing page & registration form ready
              </p>
              <p
                className={`flex items-center gap-2 ${
                  tickets.length > 0 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {tickets.length > 0 ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                {tickets.length > 0
                  ? `${tickets.length} ticket category(s) added`
                  : 'Add at least 1 ticket category in Step 5 before publishing'}
              </p>
            </div>
          </div>

          {event.status === 'published' ? (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-semibold text-emerald-900">
                  Your event is live!
                </p>
                <p className="text-xs text-emerald-700">
                  Public URL: {window.location.origin}/event/{event.slug}
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={copyPublicUrl}>
                  <Copy className="h-4 w-4" />
                  Copy Link
                </Button>
                <Link to={`/dashboard/events/${event._id}`}>
                  <Button size="sm">Go to Event Management</Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setStep(5)}>
                Back
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => navigate(`/dashboard/events/${event._id}`)}
                >
                  Save as Draft
                </Button>
                <Button loading={publishing} onClick={handlePublish}>
                  <Rocket className="h-4 w-4" />
                  Publish Event
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Preview — ${event?.name}`}
        maxWidth="max-w-5xl"
      >
        <div className="max-h-[75vh] overflow-y-auto rounded-lg border border-slate-200">
          <TemplateRenderer event={event} landingPage={landingPreviewData} />
        </div>
      </Modal>
    </div>
  );
}
