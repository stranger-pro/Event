import { EventMetaRow, getThemeStyles, SectionContent } from './TemplateParts';

export default function MinimalTemplate({
  event,
  landingPage,
  registerSlot = null,
}) {
  const theme = landingPage?.theme || {};
  const sections = (landingPage?.sections || [])
    .filter((s) => s.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const highlights = landingPage?.highlights || [];

  return (
    <div style={getThemeStyles(theme)} className="min-h-full">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="border-b border-black/10 pb-8">
          <div className="flex items-center gap-2.5">
            {event?.logoUrl && (
              <img
                src={event.logoUrl}
                alt="Event logo"
                className="h-9 w-9 rounded-lg border border-black/10 bg-white object-cover p-0.5"
              />
            )}
            <p
              className="text-xs font-bold uppercase tracking-widest"
              style={{ color: 'var(--primary)' }}
            >
              {event?.category || 'Event'} • {event?.mode || 'offline'}
            </p>
          </div>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            {landingPage?.heroHeading || event?.name}
          </h1>
          {(landingPage?.heroSubheading || event?.description) && (
            <p className="mt-2 text-base opacity-75">
              {landingPage?.heroSubheading || event?.description}
            </p>
          )}
          <div className="mt-4">
            <EventMetaRow event={event} />
          </div>
          {highlights.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-3 text-xs font-medium opacity-80">
              {highlights.map((h, i) => (
                <li key={i}>• {h}</li>
              ))}
            </ul>
          )}
          {event?.bannerUrl && (
            <img
              src={event.bannerUrl}
              alt={event.name}
              className="mt-6 h-56 w-full rounded-lg object-cover"
            />
          )}
        </div>

        <div className="divide-y divide-black/10">
          {sections.map((section) => (
            <section key={section.id} className="py-7">
              <h2 className="mb-3 text-lg font-semibold">
                {section.title || section.type}
              </h2>
              <SectionContent section={section} />
            </section>
          ))}
        </div>

        {registerSlot && (
          <div className="mt-8 rounded-xl border border-black/15 bg-white p-6 text-slate-900">
            {registerSlot}
          </div>
        )}
      </div>
    </div>
  );
}
