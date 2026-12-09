import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchLandingPage,
  saveLandingPage,
  uploadLandingImage,
} from '../../api/eventApi';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from '../ui';
import TemplateRenderer from '../../templates/TemplateRenderer';
import { getApiErrorMessage } from '../../utils/formatters';

const TEMPLATES = [
  { value: 'classic', label: 'Classic' },
  { value: 'modern', label: 'Modern' },
  { value: 'minimal', label: 'Minimal' },
];

const FONTS = [
  'Inter',
  'Poppins',
  'Roboto',
  'Open Sans',
  'Montserrat',
  'Playfair Display',
  'Space Grotesk',
];

const BUTTON_STYLES = [
  { value: 'rounded', label: 'Rounded' },
  { value: 'pill', label: 'Pill' },
  { value: 'square', label: 'Square' },
];

const SECTION_TYPES = [
  { type: 'about', title: 'About the Event', defaultContent: { text: '', images: [] } },
  { type: 'schedule', title: 'Schedule', defaultContent: [] },
  { type: 'speakers', title: 'Speakers', defaultContent: [] },
  { type: 'sponsors', title: 'Sponsors', defaultContent: [] },
  { type: 'venue', title: 'Venue & Location', defaultContent: { address: '', mapLink: '', notes: '' } },
  { type: 'faqs', title: 'FAQs', defaultContent: [] },
  { type: 'contact', title: 'Contact Us', defaultContent: { email: '', phone: '', website: '', socials: '' } },
];

export default function LandingPageBuilder({ event, onSaved }) {
  const [pageData, setPageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('sections');
  const [newHighlight, setNewHighlight] = useState('');
  const [newSectionType, setNewSectionType] = useState('about');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await fetchLandingPage(event._id);
        if (active) setPageData(res.data.landingPage);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load landing page'));
      } finally {
        if (active) setLoading(false);
      }
    }
    if (event?._id) load();
    return () => {
      active = false;
    };
  }, [event?._id]);

  function updateField(field, value) {
    setPageData((prev) => ({ ...prev, [field]: value }));
  }

  function updateTheme(key, value) {
    setPageData((prev) => ({
      ...prev,
      theme: { ...(prev.theme || {}), [key]: value },
    }));
  }

  function addHighlight() {
    const trimmed = newHighlight.trim();
    if (!trimmed) return;
    updateField('highlights', [...(pageData.highlights || []), trimmed]);
    setNewHighlight('');
  }

  function removeHighlight(index) {
    updateField(
      'highlights',
      (pageData.highlights || []).filter((_, i) => i !== index)
    );
  }

  function moveSection(index, direction) {
    const list = [...(pageData.sections || [])];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    const reordered = list.map((sec, idx) => ({ ...sec, order: idx }));
    updateField('sections', reordered);
  }

  function addSection() {
    const template = SECTION_TYPES.find((s) => s.type === newSectionType);
    if (!template) return;
    const list = [...(pageData.sections || [])];
    const next = {
      id: `sec-${template.type}-${Date.now()}`,
      type: template.type,
      title: template.title,
      enabled: true,
      order: list.length,
      content: JSON.parse(JSON.stringify(template.defaultContent)),
    };
    updateField('sections', [...list, next]);
  }

  function removeSection(index) {
    const filtered = (pageData.sections || [])
      .filter((_, i) => i !== index)
      .map((sec, idx) => ({ ...sec, order: idx }));
    updateField('sections', filtered);
  }

  function updateSection(index, patch) {
    const updated = (pageData.sections || []).map((sec, i) =>
      i === index ? { ...sec, ...patch } : sec
    );
    updateField('sections', updated);
  }

  async function handleImageUpload(file, key, onUrlReady) {
    if (!file) return;
    setUploadingKey(key);
    try {
      const res = await uploadLandingImage(event._id, file);
      onUrlReady(res.data.url);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Image upload failed'));
    } finally {
      setUploadingKey('');
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        template: pageData.template,
        theme: pageData.theme,
        heroHeading: pageData.heroHeading,
        heroSubheading: pageData.heroSubheading,
        highlights: pageData.highlights,
        sections: (pageData.sections || []).map((sec, idx) => ({
          ...sec,
          order: idx,
        })),
      };
      const res = await saveLandingPage(event._id, payload);
      setPageData(res.data.landingPage);
      toast.success('Landing page saved');
      if (onSaved) onSaved(res.data.landingPage);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save landing page'));
    } finally {
      setSaving(false);
    }
  }

  function renderSectionEditor(section, index) {
    const { type, content } = section;

    if (type === 'about') {
      const images = Array.isArray(content?.images) ? content.images : [];
      return (
        <div className="space-y-3">
          <Textarea
            label="About Text"
            rows={4}
            value={content?.text || ''}
            onChange={(e) =>
              updateSection(index, {
                content: { ...(content || {}), text: e.target.value },
              })
            }
            placeholder="Tell visitors what makes this event special..."
          />
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Section Images (optional)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {uploadingKey === `about-${index}` ? 'Uploading...' : 'Add Image'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handleImageUpload(
                      e.target.files?.[0],
                      `about-${index}`,
                      (url) =>
                        updateSection(index, {
                          content: {
                            ...(content || {}),
                            images: [...images, url],
                          },
                        })
                    )
                  }
                />
              </label>
            </div>
            {images.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {images.map((imgUrl, imgIdx) => (
                  <div key={imgIdx} className="relative">
                    <img
                      src={imgUrl}
                      alt="About section"
                      className="h-16 w-24 rounded-lg border border-slate-200 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateSection(index, {
                          content: {
                            ...(content || {}),
                            images: images.filter((_, i) => i !== imgIdx),
                          },
                        })
                      }
                      className="absolute -top-1.5 -right-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-red-600 text-xs text-white"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    if (type === 'venue') {
      return (
        <div className="space-y-3">
          <Input
            label="Address / Meeting Link"
            value={content?.address || ''}
            onChange={(e) =>
              updateSection(index, {
                content: { ...(content || {}), address: e.target.value },
              })
            }
          />
          <Input
            label="Google Maps Link (optional)"
            value={content?.mapLink || ''}
            onChange={(e) =>
              updateSection(index, {
                content: { ...(content || {}), mapLink: e.target.value },
              })
            }
          />
          <Textarea
            label="Directions / Notes"
            rows={2}
            value={content?.notes || ''}
            onChange={(e) =>
              updateSection(index, {
                content: { ...(content || {}), notes: e.target.value },
              })
            }
          />
        </div>
      );
    }

    if (type === 'contact') {
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Contact Email"
            value={content?.email || ''}
            onChange={(e) =>
              updateSection(index, {
                content: { ...(content || {}), email: e.target.value },
              })
            }
          />
          <Input
            label="Contact Phone"
            value={content?.phone || ''}
            onChange={(e) =>
              updateSection(index, {
                content: { ...(content || {}), phone: e.target.value },
              })
            }
          />
          <Input
            label="Website"
            value={content?.website || ''}
            onChange={(e) =>
              updateSection(index, {
                content: { ...(content || {}), website: e.target.value },
              })
            }
          />
          <Input
            label="Socials"
            value={content?.socials || ''}
            onChange={(e) =>
              updateSection(index, {
                content: { ...(content || {}), socials: e.target.value },
              })
            }
          />
        </div>
      );
    }

    // Repeatable array editors (schedule, speakers, sponsors, faqs)
    const rows = Array.isArray(content) ? content : [];

    function updateRow(rowIdx, patch) {
      const nextRows = rows.map((r, i) => (i === rowIdx ? { ...r, ...patch } : r));
      updateSection(index, { content: nextRows });
    }

    function addRow() {
      const emptyRow =
        type === 'schedule'
          ? { time: '', title: '', description: '' }
          : type === 'speakers'
          ? { name: '', role: '', bio: '', photoUrl: '' }
          : type === 'sponsors'
          ? { name: '', logoUrl: '', link: '' }
          : { question: '', answer: '' };
      updateSection(index, { content: [...rows, emptyRow] });
    }

    function removeRow(rowIdx) {
      updateSection(index, {
        content: rows.filter((_, i) => i !== rowIdx),
      });
    }

    return (
      <div className="space-y-3">
        {rows.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">
                Item #{rowIdx + 1}
              </span>
              <button
                type="button"
                onClick={() => removeRow(rowIdx)}
                className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
              >
                Remove
              </button>
            </div>

            {type === 'schedule' && (
              <div className="grid gap-2 sm:grid-cols-3">
                <Input
                  placeholder="Time (e.g. 10:00 AM)"
                  value={row.time || ''}
                  onChange={(e) => updateRow(rowIdx, { time: e.target.value })}
                />
                <div className="sm:col-span-2">
                  <Input
                    placeholder="Session title"
                    value={row.title || ''}
                    onChange={(e) => updateRow(rowIdx, { title: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    placeholder="Short description"
                    value={row.description || ''}
                    onChange={(e) =>
                      updateRow(rowIdx, { description: e.target.value })
                    }
                  />
                </div>
              </div>
            )}

            {type === 'speakers' && (
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Speaker name"
                    value={row.name || ''}
                    onChange={(e) => updateRow(rowIdx, { name: e.target.value })}
                  />
                  <Input
                    placeholder="Role / Title"
                    value={row.role || ''}
                    onChange={(e) => updateRow(rowIdx, { role: e.target.value })}
                  />
                </div>
                <Input
                  placeholder="Short bio"
                  value={row.bio || ''}
                  onChange={(e) => updateRow(rowIdx, { bio: e.target.value })}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {uploadingKey === `sp-${index}-${rowIdx}`
                        ? 'Uploading...'
                        : 'Upload Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(
                          e.target.files?.[0],
                          `sp-${index}-${rowIdx}`,
                          (url) => updateRow(rowIdx, { photoUrl: url })
                        )
                      }
                    />
                  </label>
                  {row.photoUrl && (
                    <img
                      src={row.photoUrl}
                      alt={row.name}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  )}
                </div>
              </div>
            )}

            {type === 'sponsors' && (
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Sponsor name"
                    value={row.name || ''}
                    onChange={(e) => updateRow(rowIdx, { name: e.target.value })}
                  />
                  <Input
                    placeholder="Website link"
                    value={row.link || ''}
                    onChange={(e) => updateRow(rowIdx, { link: e.target.value })}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {uploadingKey === `spon-${index}-${rowIdx}`
                        ? 'Uploading...'
                        : 'Upload Logo'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(
                          e.target.files?.[0],
                          `spon-${index}-${rowIdx}`,
                          (url) => updateRow(rowIdx, { logoUrl: url })
                        )
                      }
                    />
                  </label>
                  {row.logoUrl && (
                    <img
                      src={row.logoUrl}
                      alt={row.name}
                      className="h-9 max-w-24 object-contain"
                    />
                  )}
                </div>
              </div>
            )}

            {type === 'faqs' && (
              <div className="space-y-2">
                <Input
                  placeholder="Question"
                  value={row.question || ''}
                  onChange={(e) =>
                    updateRow(rowIdx, { question: e.target.value })
                  }
                />
                <Textarea
                  rows={2}
                  placeholder="Answer"
                  value={row.answer || ''}
                  onChange={(e) => updateRow(rowIdx, { answer: e.target.value })}
                />
              </div>
            )}
          </div>
        ))}
        <Button type="button" size="sm" variant="outline" onClick={addRow}>
          <Plus className="h-4 w-4" />
          Add Item
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-12">
        <Spinner size="lg" label="Loading landing page builder..." />
      </div>
    );
  }

  if (error) return <ErrorMessage message={error} />;
  if (!pageData) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={activeTab === 'sections' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('sections')}
          >
            Content & Sections
          </Button>
          <Button
            size="sm"
            variant={activeTab === 'appearance' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('appearance')}
          >
            Appearance
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-4 w-4" />
            Full Preview
          </Button>
          <Button size="sm" loading={saving} onClick={handleSave}>
            <Save className="h-4 w-4" />
            Save Page
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Left: Editor */}
        <div className="space-y-4">
          {activeTab === 'appearance' ? (
            <Card className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Template & Theme
              </h3>
              <Select
                label="Layout Template"
                value={pageData.template || 'classic'}
                onChange={(e) => updateField('template', e.target.value)}
                options={TEMPLATES}
              />

              <div className="grid grid-cols-2 gap-4">
                {[
                  ['primaryColor', 'Primary Color'],
                  ['secondaryColor', 'Secondary Color'],
                  ['backgroundColor', 'Background Color'],
                  ['textColor', 'Text Color'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      {label}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={pageData.theme?.[key] || '#2563eb'}
                        onChange={(e) => updateTheme(key, e.target.value)}
                        className="h-9 w-12 cursor-pointer rounded border border-slate-300"
                      />
                      <span className="font-mono text-xs text-slate-600">
                        {pageData.theme?.[key]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Font Family"
                  value={pageData.theme?.fontFamily || 'Inter'}
                  onChange={(e) => updateTheme('fontFamily', e.target.value)}
                  options={FONTS}
                />
                <Select
                  label="Button Style"
                  value={pageData.theme?.buttonStyle || 'rounded'}
                  onChange={(e) => updateTheme('buttonStyle', e.target.value)}
                  options={BUTTON_STYLES}
                />
              </div>
            </Card>
          ) : (
            <>
              <Card className="space-y-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Hero & Highlights
                </h3>
                <Input
                  label="Hero Heading"
                  value={pageData.heroHeading || ''}
                  onChange={(e) => updateField('heroHeading', e.target.value)}
                />
                <Textarea
                  label="Hero Subheading"
                  rows={2}
                  value={pageData.heroSubheading || ''}
                  onChange={(e) => updateField('heroSubheading', e.target.value)}
                />

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Highlights
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. Free Entry, Certificates"
                      value={newHighlight}
                      onChange={(e) => setNewHighlight(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addHighlight();
                        }
                      }}
                    />
                    <Button type="button" variant="outline" onClick={addHighlight}>
                      Add
                    </Button>
                  </div>
                  {(pageData.highlights || []).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {pageData.highlights.map((h, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                        >
                          {h}
                          <button
                            type="button"
                            onClick={() => removeHighlight(i)}
                            className="text-blue-500 hover:text-blue-800 cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Card>

              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    Sections
                  </h3>
                  <div className="flex items-center gap-2">
                    <select
                      value={newSectionType}
                      onChange={(e) => setNewSectionType(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    >
                      {SECTION_TYPES.map((s) => (
                        <option key={s.type} value={s.type}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                    <Button size="sm" variant="outline" onClick={addSection}>
                      <Plus className="h-4 w-4" />
                      Add Section
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  {(pageData.sections || []).map((section, index) => (
                    <div
                      key={section.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={section.enabled !== false}
                            onChange={(e) =>
                              updateSection(index, { enabled: e.target.checked })
                            }
                          />
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-600">
                            {section.type}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveSection(index, -1)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={index === pageData.sections.length - 1}
                            onClick={() => moveSection(index, 1)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSection(index)}
                            className="rounded p-1 text-red-500 hover:bg-red-50 cursor-pointer"
                            title="Remove section"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <Input
                        label="Section Title"
                        value={section.title || ''}
                        onChange={(e) =>
                          updateSection(index, { title: e.target.value })
                        }
                      />

                      {renderSectionEditor(section, index)}
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>

        {/* Right: Live Preview */}
        <Card padding="p-0" className="overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Live Preview ({pageData.template})
          </div>
          <div className="max-h-[760px] overflow-y-auto">
            <TemplateRenderer event={event} landingPage={pageData} />
          </div>
        </Card>
      </div>

      {/* Full-Page Preview Modal */}
      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Full Page Preview — ${event?.name}`}
        maxWidth="max-w-5xl"
      >
        <div className="max-h-[75vh] overflow-y-auto rounded-lg border border-slate-200">
          <TemplateRenderer event={event} landingPage={pageData} />
        </div>
      </Modal>
    </div>
  );
}
