import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  fetchPublicEvent,
  submitPublicRegistration,
} from '../../api/publicApi';
import { Badge, Spinner } from '../../components/ui';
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
  }, [loadPublicEvent]);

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
      // Refresh event seats in case the last seat was just taken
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

  const { event, landingPage, form, tickets, registrationState } = payload;
  const badgeInfo = STATE_BADGES[registrationState] || STATE_BADGES.closed;

  const registerSlot = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h3 className="text-lg font-bold text-slate-900">Register Now</h3>
        <Badge variant={badgeInfo.variant}>{badgeInfo.label}</Badge>
      </div>

      <DynamicForm
        fields={form?.fields || []}
        tickets={tickets || []}
        registrationState={registrationState}
        submitting={submitting}
        serverErrors={serverErrors}
        onSubmit={handleRegister}
        buttonStyle={landingPage?.theme?.buttonStyle || 'rounded'}
      />
    </div>
  );

  return (
    <div className="min-h-screen">
      <TemplateRenderer
        event={event}
        landingPage={landingPage}
        registerSlot={registerSlot}
      />
    </div>
  );
}
