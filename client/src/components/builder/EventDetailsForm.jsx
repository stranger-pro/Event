import { useEffect, useState } from 'react';
import { ImagePlus, Save } from 'lucide-react';
import { Button, Input, Select, Textarea } from '../ui';

const CATEGORIES = [
  'Technology',
  'Workshop',
  'Conference',
  'Hackathon',
  'Cultural',
  'Sports',
  'General',
];

const MODES = [
  { value: 'offline', label: 'Offline (In-Person)' },
  { value: 'online', label: 'Online (Virtual)' },
];

function toInputDate(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

export default function EventDetailsForm({
  initialEvent = null,
  showMedia = false,
  detailsOnly = false,
  mediaOnly = false,
  submitting = false,
  submitLabel = 'Save & Continue',
  onSubmit,
}) {
  const [form, setForm] = useState({
    name: initialEvent?.name || '',
    description: initialEvent?.description || '',
    category: initialEvent?.category || 'Technology',
    date: toInputDate(initialEvent?.date),
    startTime: initialEvent?.startTime || '',
    endTime: initialEvent?.endTime || '',
    mode: initialEvent?.mode || 'offline',
    venue: initialEvent?.venue || '',
    organizerName: initialEvent?.organizer?.name || '',
    organizerEmail: initialEvent?.organizer?.email || '',
    organizerPhone: initialEvent?.organizer?.phone || '',
    contactEmail: initialEvent?.contact?.email || '',
    contactPhone: initialEvent?.contact?.phone || '',
    videoUrl: initialEvent?.videoUrl || '',
  });
  const [formError, setFormError] = useState('');

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(
    initialEvent?.bannerUrl || ''
  );
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(initialEvent?.logoUrl || '');

  useEffect(() => {
    if (initialEvent) {
      setBannerPreview(initialEvent.bannerUrl || '');
      setLogoPreview(initialEvent.logoUrl || '');
    }
  }, [initialEvent]);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (formError) setFormError('');
  }

  function handleImageSelect(file, type) {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setFormError('Only JPEG, PNG, and WebP images are allowed');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Images must be under 5 MB');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    if (type === 'banner') {
      setBannerFile(file);
      setBannerPreview(previewUrl);
    } else {
      setLogoFile(file);
      setLogoPreview(previewUrl);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!mediaOnly) {
      if (!form.name.trim() || form.name.trim().length < 2) {
        setFormError('Event name must be at least 2 characters');
        return;
      }
      if (!form.date) {
        setFormError('Please select an event date');
        return;
      }
      if (form.startTime && form.endTime && form.endTime <= form.startTime) {
        setFormError('End time must be later than start time');
        return;
      }
    }

    const payload = new FormData();
    if (!mediaOnly) {
      payload.append('name', form.name.trim());
      payload.append('description', form.description.trim());
      payload.append('category', form.category);
      payload.append('date', form.date);
      payload.append('startTime', form.startTime);
      payload.append('endTime', form.endTime);
      payload.append('mode', form.mode);
      payload.append('venue', form.venue.trim());
      payload.append(
        'organizer',
        JSON.stringify({
          name: form.organizerName.trim(),
          email: form.organizerEmail.trim(),
          phone: form.organizerPhone.trim(),
        })
      );
      payload.append(
        'contact',
        JSON.stringify({
          email: form.contactEmail.trim(),
          phone: form.contactPhone.trim(),
        })
      );
      payload.append('videoUrl', form.videoUrl.trim());
    }

    if ((showMedia || mediaOnly) && bannerFile) {
      payload.append('banner', bannerFile);
    }
    if ((showMedia || mediaOnly) && logoFile) {
      payload.append('logo', logoFile);
    }

    onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {formError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {formError}
        </div>
      )}

      {!mediaOnly && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Event Name *"
              placeholder="Enter event name"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
            />
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => handleChange('category', e.target.value)}
              options={CATEGORIES}
            />
          </div>

          <Textarea
            label="Event Description"
            rows={3}
            placeholder="Describe your event, agenda, and who should attend..."
            value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Event Date *"
              type="date"
              value={form.date}
              onChange={(e) => handleChange('date', e.target.value)}
            />
            <Input
              label="Start Time"
              type="time"
              value={form.startTime}
              onChange={(e) => handleChange('startTime', e.target.value)}
            />
            <Input
              label="End Time"
              type="time"
              value={form.endTime}
              onChange={(e) => handleChange('endTime', e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Event Mode"
              value={form.mode}
              onChange={(e) => handleChange('mode', e.target.value)}
              options={MODES}
            />
            <Input
              label={form.mode === 'online' ? 'Meeting Link / Platform' : 'Venue Address'}
              placeholder={
                form.mode === 'online'
                  ? 'https://meet.google.com/...'
                  : 'Main Auditorium, Campus'
              }
              value={form.venue}
              onChange={(e) => handleChange('venue', e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Organizer Name"
              value={form.organizerName}
              onChange={(e) => handleChange('organizerName', e.target.value)}
            />
            <Input
              label="Organizer Email"
              type="email"
              value={form.organizerEmail}
              onChange={(e) => handleChange('organizerEmail', e.target.value)}
            />
            <Input
              label="Organizer Phone"
              value={form.organizerPhone}
              onChange={(e) => handleChange('organizerPhone', e.target.value)}
            />
          </div>

          {!detailsOnly && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Public Support Email"
                type="email"
                value={form.contactEmail}
                onChange={(e) => handleChange('contactEmail', e.target.value)}
              />
              <Input
                label="Public Support Phone"
                value={form.contactPhone}
                onChange={(e) => handleChange('contactPhone', e.target.value)}
              />
            </div>
          )}

          <Input
            label="Promo Video URL (optional)"
            type="url"
            placeholder="https://youtube.com/..."
            value={form.videoUrl}
            onChange={(e) => handleChange('videoUrl', e.target.value)}
          />
        </>
      )}

      {(showMedia || mediaOnly) && (
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Event Banner Image (optional)
            </label>
            {bannerPreview ? (
              <img
                src={bannerPreview}
                alt="Banner preview"
                className="mb-3 h-40 w-full rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="mb-3 flex h-40 w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                <ImagePlus className="h-8 w-8" />
                <span className="mt-1 text-xs">16:9 banner recommended</span>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleImageSelect(e.target.files?.[0], 'banner')}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Event Logo (optional)
            </label>
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Logo preview"
                className="mb-3 h-40 w-40 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="mb-3 flex h-40 w-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                <ImagePlus className="h-8 w-8" />
                <span className="mt-1 text-xs">Square logo</span>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleImageSelect(e.target.files?.[0], 'logo')}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <Button type="submit" loading={submitting}>
          <Save className="h-4 w-4" />
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
