import ClassicTemplate from './ClassicTemplate';
import ModernTemplate from './ModernTemplate';
import MinimalTemplate from './MinimalTemplate';

export default function TemplateRenderer({
  event,
  landingPage,
  registerSlot = null,
}) {
  const template = landingPage?.template || 'classic';

  if (template === 'modern') {
    return (
      <ModernTemplate
        event={event}
        landingPage={landingPage}
        registerSlot={registerSlot}
      />
    );
  }

  if (template === 'minimal') {
    return (
      <MinimalTemplate
        event={event}
        landingPage={landingPage}
        registerSlot={registerSlot}
      />
    );
  }

  return (
    <ClassicTemplate
      event={event}
      landingPage={landingPage}
      registerSlot={registerSlot}
    />
  );
}
