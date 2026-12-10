import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Download,
  Mail,
  MapPin,
  Ticket,
} from 'lucide-react';
import { fetchPublicRegistration } from '../../api/publicApi';
import { Badge, Button, Card, Spinner } from '../../components/ui';
import EventUnavailablePage from './EventUnavailablePage';
import { formatDate } from '../../utils/formatters';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function RegistrationConfirmationPage() {
  const { registrationId } = useParams();
  const location = useLocation();
  const [registration, setRegistration] = useState(
    location.state?.registration || null
  );
  const [loading, setLoading] = useState(!location.state?.registration);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetchPublicRegistration(registrationId);
        if (active) setRegistration(res.data.registration);
      } catch {
        if (active && !location.state?.registration) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [registrationId, location.state?.registration]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner size="lg" label="Loading confirmation..." />
      </div>
    );
  }

  if (notFound || !registration) {
    return (
      <EventUnavailablePage
        title="Registration Not Found"
        message="We could not find a registration with that ID."
      />
    );
  }

  const ev = registration.event;
  const ticket = registration.ticketCategory;
  const qrUrl = `${import.meta.env.VITE_API_URL}/public/registrations/${registration.registrationId}/ticket`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Card className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Registration Confirmed!
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            You are registered for <span className="font-semibold">{ev?.name}</span>
          </p>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Registration ID
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-blue-900">
            {registration.registrationId}
          </p>
        </div>

        {/* QR Ticket */}
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <img
            src={qrUrl}
            alt={`QR ticket for ${registration.registrationId}`}
            className="h-40 w-40 rounded-lg border border-slate-100 p-1"
          />
          <a
            href={qrUrl}
            download={`${registration.registrationId}-ticket.png`}
          >
            <Button size="sm" variant="outline">
              <Download className="h-4 w-4" />
              Download QR Ticket
            </Button>
          </a>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Participant</span>
            <span className="font-medium text-slate-900">
              {registration.name || registration.email}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Ticket className="h-4 w-4" /> Ticket Category
            </span>
            <Badge variant="info">{ticket?.name || 'Ticket'}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Calendar className="h-4 w-4" /> Date
            </span>
            <span className="font-medium text-slate-900">
              {formatDate(ev?.date)}
            </span>
          </div>
          {ev?.venue && (
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <MapPin className="h-4 w-4" /> Venue
              </span>
              <span className="text-right font-medium text-slate-900">
                {ev.venue}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          <p>
            Please check your email (<strong>{registration.email}</strong>) for
            your confirmation details and keep your QR ticket ready at check-in.
          </p>
        </div>

        {ev?.slug && (
          <div className="text-center">
            <Link to={`/event/${ev.slug}`}>
              <Button variant="outline">Back to Event Page</Button>
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
