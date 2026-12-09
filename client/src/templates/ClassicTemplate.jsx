import { EventMetaRow, getThemeStyles, SectionContent } from './TemplateParts';

export default function ClassicTemplate({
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
      {/* Hero Banner */}
      <div
        className="px-6 py-12 text-white"
        style={{
          background: `linear-gradient(135deg, var(--primary), var(--secondary))`,
        }}
      >
        <div className="mx-auto max-w-5xl">
          {event?.bannerUrl && (
            <img
              src={event.bannerUrl}
              alt={event.name}
              className="mb-6 h-56 w-full rounded-xl object-cover shadow-md"
            />
          )}
          <div className="flex items-center gap-3">
            {event?.logoUrl && (
              <img
                src={event.logoUrl}
                alt="Event logo"
                className="h-12 w-12 rounded-lg bg-white object-cover p-1"
              />
            )}
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              {event?.category || 'Event'} • {event?.mode || 'offline'}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            {landingPage?.heroHeading || event?.name}
          </h1>
          {(landingPage?.heroSubheading || event?.description) && (
            <p className="mt-2 max-w-2xl text-base opacity-90">
              {landingPage?.heroSubheading || event?.description}
            </p>
          )}
          <div className="mt-5">
            <EventMetaRow event={event} />
          </div>
          {highlights.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {highlights.map((h, i) => (
                <span
                  key={i}
                  className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium"
                >
                  {h}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content + Registration */}
      <div className="mx-auto grid max-w-5xl gap-8 px-6 py-10 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {sections.map((section) => (
            <section
              key={section.id}
              className="rounded-xl border border-black/10 p-5"
            >
              <h2
                className="mb-3 text-xl font-bold"
                style={{ color: 'var(--primary)' }}
              >
                {section.title || section.type}
              </h2>
              <SectionContent section={section} />
            </section>
          ))}
        </div>

        {registerSlot && (
          <div className="lg:col-span-1">
            <div className="sticky top-6 rounded-xl border border-black/10 bg-white/95 p-5 text-slate-900 shadow-sm">
              {registerSlot}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
