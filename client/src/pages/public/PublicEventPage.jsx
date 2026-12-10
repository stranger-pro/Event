import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Lock, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchPublicEvent,
  submitPublicRegistration,
} from '../../api/publicApi';
import { useAuth } from '../../context/AuthContext';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { Badge, Button, Spinner } from '../../components/ui';
import DynamicForm from '../../components/form/DynamicForm';
import TemplateRenderer from '../../templates/TemplateRenderer';
import EventUnavailablePage from './EventUnavailablePage';
import { getApiErrorMessage } from '../../utils/formatters';

const STATE_BADGES = {
  open: { label: 'Registrations Open', variant: 'success' },
  not_started: { label: 'Opening Soon', variant: 'warning' },
  closed: { label: 'Registrations Closed', variant: 'danger' },
  sold_out: { label: 'Sold Out', variant: 'danger' },
};

export default function PublicEventPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, organization } = useAuth();

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);

  const loadPublicEvent = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const res = await fetchPublicEvent(slug);
      setPayload(res.data);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadPublicEvent();
  }, [loadPublicEvent, isAuthenticated]);

  // Basic SEO: update document title and meta description
  useEffect(() => {
    const ev = payload?.event;
    if (!ev) return;

    const prevTitle = document.title;
    document.title = `${ev.name} | EventCraft`;

    let metaDesc = document.querySelector('meta[name="description"]');
    let createdMeta = false;
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
      createdMeta = true;
    }
    const prevContent = metaDesc.getAttribute('content') || '';
    metaDesc.setAttribute(
      'content',
      ev.description || `Register for ${ev.name} on EventCraft.`
    );

    return () => {
      document.title = prevTitle;
      if (createdMeta) {
        metaDesc.remove();
      } else {
        metaDesc.setAttribute('content', prevContent);
      }
    };
  }, [payload?.event]);

  async function handleRegister(formValues) {
    setSubmitting(true);
    setServerErrors([]);
    try {
      const res = await submitPublicRegistration(slug, formValues);
      const regId = res.data?.registration?.registrationId;
      toast.success('Registration confirmed!');
      navigate(`/registration/${regId}`, {
        state: { registration: res.data?.registration },
      });
    } catch (err) {
      const fieldErrors = err?.response?.data?.errors || [];
      if (fieldErrors.length > 0) {
        setServerErrors(fieldErrors);
      }
      toast.error(getApiErrorMessage(err, 'Registration failed'));
      loadPublicEvent();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner size="lg" label="Loading event page..." />
      </div>
    );
  }

  if (notFound || !payload?.event) {
    return <EventUnavailablePage />;
  }

  const { event, landingPage, form, tickets, registrationState, userRegistration } =
    payload;
  const badgeInfo = STATE_BADGES[registrationState] || STATE_BADGES.closed;
  const redirectTarget = encodeURIComponent(`/event/${slug}`);

  const registerSlot = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h3 className="text-lg font-bold text-slate-900">
          {userRegistration ? 'Already Booked' : 'Register Now'}
        </h3>
        {userRegistration ? (
          <Badge variant="success">Already Booked</Badge>
        ) : (
          <Badge variant={badgeInfo.variant}>{badgeInfo.label}</Badge>
        )}
      </div>

      {userRegistration ? (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="font-semibold text-emerald-950">
              You have already booked this ticket!
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              Ticket:{' '}
              <strong>{userRegistration.ticketCategory?.name || 'Pass'}</strong>
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-emerald-900">
              ID: {userRegistration.registrationId}
            </p>
          </div>
          <Link to={`/registration/${userRegistration.registrationId}`}>
            <Button className="w-full">
              <Ticket className="h-4 w-4" />
              Get Your Ticket Details
            </Button>
          </Link>
        </div>
      ) : !isAuthenticated && registrationState === 'open' ? (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-blue-600">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">
              Login required to register
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Sign in or create a free account to select your ticket and complete
              registration.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Link to={`/login?redirect=${redirectTarget}`}>
              <Button className="w-full">Login to Register</Button>
            </Link>
            <Link to={`/register?redirect=${redirectTarget}`}>
              <Button variant="outline" className="w-full">
                Create Free Account
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <DynamicForm
          fields={form?.fields || []}
          tickets={tickets || []}
          registrationState={registrationState}
          submitting={submitting}
          serverErrors={serverErrors}
          initialValues={{
            full_name: organization?.name || '',
            email: organization?.email || '',
            phone: organization?.phone || '',
          }}
          onSubmit={handleRegister}
          buttonStyle={landingPage?.theme?.buttonStyle || 'rounded'}
        />
      )}
    </div>
  );

  return (
    <div className="min-h-screen">
      <PublicNavbar />
      <TemplateRenderer
        event={event}
        landingPage={landingPage}
        registerSlot={registerSlot}
      />
    </div>
  );
}
