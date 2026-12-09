import { EventMetaRow, getThemeStyles, SectionContent } from './TemplateParts';

export default function ModernTemplate({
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
      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Split Hero Card */}
        <div className="grid items-center gap-6 rounded-2xl border border-black/10 p-6 shadow-sm md:grid-cols-2">
          <div>
            <div className="flex items-center gap-2.5">
              {event?.logoUrl && (
                <img
                  src={event.logoUrl}
                  alt="Event logo"
                  className="h-10 w-10 rounded-lg border border-black/10 bg-white object-cover p-0.5"
                />
              )}
              <span
                className="inline-block rounded-full px-3 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {event?.category || 'Event'} • {event?.mode || 'offline'}
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {landingPage?.heroHeading || event?.name}
            </h1>
            {(landingPage?.heroSubheading || event?.description) && (
              <p className="mt-2 text-sm opacity-80">
                {landingPage?.heroSubheading || event?.description}
              </p>
            )}
            <div className="mt-4">
              <EventMetaRow event={event} />
            </div>
            {highlights.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {highlights.map((h, i) => (
                  <span
                    key={i}
                    className="rounded-md border border-black/10 px-2.5 py-1 text-xs font-medium"
                  >
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>

          {event?.bannerUrl ? (
            <img
              src={event.bannerUrl}
              alt={event.name}
              className="h-64 w-full rounded-xl object-cover"
            />
          ) : (
            <div
              className="flex h-64 items-center justify-center rounded-xl text-white"
              style={{
                background: `linear-gradient(135deg, var(--primary), var(--secondary))`,
              }}
            >
              <span className="text-2xl font-bold">{event?.name}</span>
            </div>
          )}
        </div>

        {/* Sections + Register */}
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {sections.map((section) => (
              <section
                key={section.id}
                className="rounded-2xl border border-black/10 p-5"
              >
                <div className="mb-3 flex items-center gap-2">
                  <span
                    className="h-5 w-1.5 rounded-full"
                    style={{ backgroundColor: 'var(--primary)' }}
                  />
                  <h2 className="text-lg font-bold">
                    {section.title || section.type}
                  </h2>
                </div>
                <SectionContent section={section} />
              </section>
            ))}
          </div>

          {registerSlot && (
            <div className="lg:col-span-1">
              <div className="sticky top-6 rounded-2xl border border-black/10 bg-white p-5 text-slate-900 shadow-md">
                {registerSlot}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
