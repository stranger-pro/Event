import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchEventForm, saveEventForm } from '../../api/eventApi';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  Select,
  Spinner,
} from '../ui';
import DynamicForm from '../form/DynamicForm';
import { getApiErrorMessage } from '../../utils/formatters';

const FIELD_TYPES = [
  { value: 'text', label: 'Short Text' },
  { value: 'textarea', label: 'Long Text (Textarea)' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
];

const PRESET_FIELDS = [
  { key: 'full_name', label: 'Full Name', type: 'text', required: true, placeholder: 'Enter your full name' },
  { key: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'Enter your email' },
  { key: 'phone', label: 'Phone Number', type: 'phone', required: true, placeholder: 'Enter your phone' },
  { key: 'college', label: 'College / University', type: 'text', required: true, placeholder: 'Your college name' },
  { key: 'branch', label: 'Course / Branch', type: 'text', required: false, placeholder: 'e.g. CSE, IT' },
  { key: 'year_of_study', label: 'Year of Study', type: 'dropdown', required: false, options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'] },
  { key: 'company', label: 'Company', type: 'text', required: false, placeholder: 'Organization / Company' },
  { key: 'designation', label: 'Designation', type: 'text', required: false, placeholder: 'Your role' },
  { key: 'age', label: 'Age', type: 'number', required: false, validation: { min: 10, max: 100 } },
  { key: 'gender', label: 'Gender', type: 'radio', required: false, options: ['Male', 'Female', 'Other', 'Prefer not to say'] },
  { key: 'address', label: 'Address', type: 'textarea', required: false, placeholder: 'City, State' },
];

function slugifyKey(label) {
  return (
    String(label || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || `field_${Date.now()}`
  );
}

export default function FormBuilder({ eventId, onSaved }) {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await fetchEventForm(eventId);
        if (active) setFields(res.data.form?.fields || []);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load form'));
      } finally {
        if (active) setLoading(false);
      }
    }
    if (eventId) load();
    return () => {
      active = false;
    };
  }, [eventId]);

  function addPresetField(preset) {
    if (fields.some((f) => f.key === preset.key)) {
      toast.error(`${preset.label} is already in the form`);
      return;
    }
    setFields((prev) => [
      ...prev,
      {
        ...preset,
        options: preset.options ? [...preset.options] : [],
        validation: preset.validation ? { ...preset.validation } : {},
        order: prev.length,
        isDefault: preset.key === 'email',
      },
    ]);
  }

  function addCustomField() {
    const uniqueNum = fields.length + 1;
    setFields((prev) => [
      ...prev,
      {
        key: `custom_field_${Date.now().toString().slice(-4)}`,
        label: `Custom Question ${uniqueNum}`,
        type: 'text',
        required: false,
        placeholder: '',
        options: [],
        validation: {},
        order: prev.length,
        isDefault: false,
      },
    ]);
  }

  function updateField(index, patch) {
    setFields((prev) =>
      prev.map((f, i) => (i === index ? { ...f, ...patch } : f))
    );
  }

  function moveField(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setFields(copy.map((f, idx) => ({ ...f, order: idx })));
  }

  function removeField(index) {
    if (fields[index]?.key === 'email') {
      toast.error('Email field is mandatory and cannot be removed');
      return;
    }
    setFields((prev) =>
      prev.filter((_, i) => i !== index).map((f, idx) => ({ ...f, order: idx }))
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      const prepared = fields.map((f, idx) => ({
        ...f,
        key: f.key === 'email' ? 'email' : slugifyKey(f.key || f.label),
        order: idx,
        options: ['dropdown', 'radio', 'checkbox'].includes(f.type)
          ? (f.options || []).map((o) => o.trim()).filter(Boolean)
          : [],
      }));
      const res = await saveEventForm(eventId, prepared);
      setFields(res.data.form.fields);
      toast.success('Registration form saved');
      if (onSaved) onSaved(res.data.form);
    } catch (err) {
      const firstIssue = err?.response?.data?.errors?.[0]?.message;
      toast.error(firstIssue || getApiErrorMessage(err, 'Failed to save form'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="py-12">
        <Spinner size="lg" label="Loading form builder..." />
      </div>
    );
  }

  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="space-y-4">
      {/* Preset Field Picker */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Quick-Add Preset Fields
            </h3>
            <p className="text-xs text-slate-500">
              Click any preset to add it, or add your own custom field
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={addCustomField}>
              <Plus className="h-4 w-4" />
              Add Custom Field
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              <Save className="h-4 w-4" />
              Save Form
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_FIELDS.map((preset) => {
            const added = fields.some((f) => f.key === preset.key);
            return (
              <button
                key={preset.key}
                type="button"
                disabled={added}
                onClick={() => addPresetField(preset)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  added
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer'
                }`}
              >
                + {preset.label}
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Field Editors */}
        <div className="space-y-3">
          {fields.map((field, index) => {
            const isEmail = field.key === 'email';
            const hasOptions = ['dropdown', 'radio', 'checkbox'].includes(
              field.type
            );

            return (
              <Card key={field.key + '-' + index} padding="p-4" className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      #{index + 1}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      key: {field.key}
                    </span>
                    {isEmail && (
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                        Required Default
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveField(index, -1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === fields.length - 1}
                      onClick={() => moveField(index, 1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isEmail}
                      onClick={() => removeField(index)}
                      className="rounded p-1 text-red-500 hover:bg-red-50 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Field Label"
                    value={field.label}
                    onChange={(e) => updateField(index, { label: e.target.value })}
                  />
                  <Select
                    label="Field Type"
                    disabled={isEmail}
                    value={field.type}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      const needsOptions = ['dropdown', 'radio', 'checkbox'].includes(nextType);
                      updateField(index, {
                        type: nextType,
                        options:
                          needsOptions && (!field.options || field.options.length === 0)
                            ? ['Option 1', 'Option 2']
                            : field.options,
                      });
                    }}
                    options={FIELD_TYPES}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Placeholder"
                    value={field.placeholder || ''}
                    onChange={(e) =>
                      updateField(index, { placeholder: e.target.value })
                    }
                  />
                  {!isEmail && (
                    <Input
                      label="Field Key (slug)"
                      value={field.key}
                      onChange={(e) =>
                        updateField(index, { key: e.target.value })
                      }
                    />
                  )}
                </div>

                {hasOptions && (
                  <Input
                    label="Options (comma-separated)"
                    value={(field.options || []).join(', ')}
                    onChange={(e) =>
                      updateField(index, {
                        options: e.target.value.split(',').map((s) => s.trimStart()),
                      })
                    }
                    placeholder="Option 1, Option 2, Option 3"
                  />
                )}

                {field.type === 'number' && (
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Min Value"
                      type="number"
                      value={field.validation?.min ?? ''}
                      onChange={(e) =>
                        updateField(index, {
                          validation: {
                            ...(field.validation || {}),
                            min: e.target.value === '' ? undefined : Number(e.target.value),
                          },
                        })
                      }
                    />
                    <Input
                      label="Max Value"
                      type="number"
                      value={field.validation?.max ?? ''}
                      onChange={(e) =>
                        updateField(index, {
                          validation: {
                            ...(field.validation || {}),
                            max: e.target.value === '' ? undefined : Number(e.target.value),
                          },
                        })
                      }
                    />
                  </div>
                )}

                {(field.type === 'text' || field.type === 'textarea') && (
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Min Length"
                      type="number"
                      value={field.validation?.minLength ?? ''}
                      onChange={(e) =>
                        updateField(index, {
                          validation: {
                            ...(field.validation || {}),
                            minLength:
                              e.target.value === '' ? undefined : Number(e.target.value),
                          },
                        })
                      }
                    />
                    <Input
                      label="Max Length"
                      type="number"
                      value={field.validation?.maxLength ?? ''}
                      onChange={(e) =>
                        updateField(index, {
                          validation: {
                            ...(field.validation || {}),
                            maxLength:
                              e.target.value === '' ? undefined : Number(e.target.value),
                          },
                        })
                      }
                    />
                  </div>
                )}

                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(field.required)}
                    disabled={isEmail}
                    onChange={(e) =>
                      updateField(index, { required: e.target.checked })
                    }
                  />
                  <span>Required field</span>
                </label>
              </Card>
            );
          })}
        </div>

        {/* Live DynamicForm Preview */}
        <Card className="h-fit sticky top-6">
          <h3 className="mb-1 text-base font-semibold text-slate-900">
            Live Form Preview
          </h3>
          <p className="mb-4 text-xs text-slate-500">
            Visitors will see this exact form on your public event page.
          </p>
          <DynamicForm
            previewMode
            fields={fields}
            onSubmit={() => toast.success('Form validation passed!')}
          />
        </Card>
      </div>
    </div>
  );
}
