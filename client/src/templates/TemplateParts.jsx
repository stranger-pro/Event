import { Calendar, Clock, MapPin, Globe, Mail, Phone, Video } from 'lucide-react';
import { formatDate } from '../utils/formatters';

export function getThemeStyles(theme = {}) {
  const buttonRadius =
    theme.buttonStyle === 'pill'
      ? '9999px'
      : theme.buttonStyle === 'square'
        ? '0px'
        : '0.5rem';

  return {
    '--primary': theme.primaryColor || '#ebe424',
    '--secondary': theme.secondaryColor || '#ae1e8f',
    '--bg': theme.backgroundColor || '#ffffff',
    '--text': theme.textColor || '#111827',
    '--font': theme.fontFamily || 'Inter, sans-serif',
    '--btn-radius': buttonRadius,
    backgroundColor: theme.backgroundColor || '#ffffff',
    color: theme.textColor || '#111827',
    fontFamily: theme.fontFamily || 'Inter, sans-serif',
  };
}

export function SectionContent({ section }) {
  const { type, content } = section;

  if (type === 'about') {
    const text = content?.text || '';
    const images = Array.isArray(content?.images) ? content.images : [];
    return (
      <div className="space-y-4">
        <p className="whitespace-pre-line text-sm leading-relaxed opacity-85">
          {text || 'Event details coming soon.'}
        </p>
        {images.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {images.map((src, i) => (
              <img
                key={i}
                src={src}
                alt="About"
                className="h-44 w-full rounded-lg object-cover"
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (type === 'schedule') {
    const items = Array.isArray(content) ? content : [];
    if (items.length === 0) {
      return <p className="text-sm opacity-70">Schedule will be announced soon.</p>;
    }
    return (
      <div className="space-y-3">
        {items.map((item, i) => (
          <div
            key={i}
            className="flex flex-col gap-1 rounded-lg border border-black/10 p-3 sm:flex-row sm:items-start sm:gap-4"
          >
            <span
              className="shrink-0 text-xs font-bold uppercase tracking-wide"
              style={{ color: 'var(--primary)' }}
            >
              {item.time || 'TBA'}
            </span>
            <div>
              <p className="font-semibold">{item.title || 'Session'}</p>
              {item.description && (
                <p className="mt-0.5 text-sm opacity-75">{item.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'speakers') {
    const speakers = Array.isArray(content) ? content : [];
    if (speakers.length === 0) {
      return <p className="text-sm opacity-70">Speakers will be announced soon.</p>;
    }
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {speakers.map((sp, i) => (
          <div
            key={i}
            className="flex items-start gap-3 rounded-lg border border-black/10 p-3"
          >
            {sp.photoUrl ? (
              <img
                src={sp.photoUrl}
                alt={sp.name}
                className="h-14 w-14 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {(sp.name || 'S').charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <p className="font-semibold">{sp.name || 'Speaker'}</p>
              {sp.role && <p className="text-xs opacity-75">{sp.role}</p>}
              {sp.bio && <p className="mt-1 text-xs opacity-80">{sp.bio}</p>}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'sponsors') {
    const sponsors = Array.isArray(content) ? content : [];
    if (sponsors.length === 0) {
      return <p className="text-sm opacity-70">Sponsors will be updated soon.</p>;
    }
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {sponsors.map((sp, i) => (
          <a
            key={i}
            href={sp.link || '#'}
            target={sp.link ? '_blank' : undefined}
            rel="noreferrer"
            className="flex flex-col items-center justify-center rounded-lg border border-black/10 p-3 text-center hover:bg-black/5"
          >
            {sp.logoUrl && (
              <img
                src={sp.logoUrl}
                alt={sp.name}
                className="mb-2 h-12 max-w-full object-contain"
              />
            )}
            <span className="text-sm font-medium">{sp.name || 'Sponsor'}</span>
          </a>
        ))}
      </div>
    );
  }

  if (type === 'venue') {
    return (
      <div className="space-y-2 text-sm">
        <p className="font-medium">{content?.address || 'Venue TBA'}</p>
        {content?.notes && <p className="opacity-80">{content.notes}</p>}
        {content?.mapLink && (
          <a
            href={content.mapLink}
            target="_blank"
            rel="noreferrer"
            className="inline-block font-medium underline"
            style={{ color: 'var(--primary)' }}
          >
            View on Map
          </a>
        )}
      </div>
    );
  }

  if (type === 'faqs') {
    const faqs = Array.isArray(content) ? content : [];
    if (faqs.length === 0) {
      return <p className="text-sm opacity-70">No FAQs added yet.</p>;
    }
    return (
      <div className="space-y-3">
        {faqs.map((faq, i) => (
          <div key={i} className="rounded-lg border border-black/10 p-3">
            <p className="font-semibold">{faq.question}</p>
            <p className="mt-1 text-sm opacity-80">{faq.answer}</p>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'contact') {
    return (
      <div className="space-y-1.5 text-sm">
        {content?.email && (
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 opacity-70" />
            <span>{content.email}</span>
          </p>
        )}
        {content?.phone && (
          <p className="flex items-center gap-2">
            <Phone className="h-4 w-4 opacity-70" />
            <span>{content.phone}</span>
          </p>
        )}
        {content?.website && (
          <p className="flex items-center gap-2">
            <Globe className="h-4 w-4 opacity-70" />
            <a
              href={content.website}
              target="_blank"
              rel="noreferrer"
              className="underline"
              style={{ color: 'var(--primary)' }}
            >
              {content.website}
            </a>
          </p>
        )}
        {content?.socials && <p className="opacity-80">{content.socials}</p>}
      </div>
    );
  }

  return null;
}

export function EventMetaRow({ event }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-sm opacity-90">
      <span className="inline-flex items-center gap-1.5">
        <Calendar className="h-4 w-4" />
        {formatDate(event?.date)}
      </span>
      {(event?.startTime || event?.endTime) && (
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4" />
          {event.startTime}
          {event.endTime ? ` - ${event.endTime}` : ''}
        </span>
      )}
      {event?.venue && (
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-4 w-4" />
          {event.venue}
        </span>
      )}
      {event?.videoUrl && (
        <a
          href={event.videoUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 underline"
        >
          <Video className="h-4 w-4" />
          Promo Video
        </a>
      )}
    </div>
  );
}
