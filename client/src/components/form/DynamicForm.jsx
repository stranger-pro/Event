import { useEffect, useState } from 'react';
import { Button } from '../ui';

const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function DynamicForm({
  fields = [],
  tickets = [],
  registrationState = 'open',
  previewMode = false,
  submitting = false,
  serverErrors = [],
  initialValues = {},
  onSubmit,
  submitLabel = 'Complete Registration',
  buttonStyle = 'rounded',
}) {
  const [values, setValues] = useState(() => ({ ...initialValues }));
  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [errors, setErrors] = useState({});

  const sortedFields = [...fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  useEffect(() => {
    const firstAvailable = tickets.find((t) => (t.remaining ?? t.quantity - (t.registeredCount || 0)) > 0);
    if (firstAvailable && !selectedTicketId) {
      setSelectedTicketId(firstAvailable._id);
    }
  }, [tickets, selectedTicketId]);

  useEffect(() => {
    if (serverErrors && serverErrors.length > 0) {
      const next = {};
      serverErrors.forEach((err) => {
        if (err.field) next[err.field] = err.message;
      });
      setErrors((prev) => ({ ...prev, ...next }));
    }
  }, [serverErrors]);

  function handleFieldChange(key, nextValue) {
    setValues((prev) => ({ ...prev, [key]: nextValue }));
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  }

  function handleCheckboxToggle(key, option) {
    const current = Array.isArray(values[key]) ? values[key] : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    handleFieldChange(key, next);
  }

  function validateClient() {
    const nextErrors = {};

    if (!previewMode && tickets.length > 0 && !selectedTicketId) {
      nextErrors.ticketCategoryId = 'Please select a ticket category';
    }

    for (const field of sortedFields) {
      const val = values[field.key];
      const rules = field.validation || {};

      if (field.type === 'checkbox') {
        const list = Array.isArray(val) ? val : [];
        if (field.required && list.length < 1) {
          nextErrors[field.key] = `Please select at least one option for ${field.label}`;
        }
        continue;
      }

      const strVal = val === undefined || val === null ? '' : String(val).trim();

      if (field.required && !strVal) {
        nextErrors[field.key] = `${field.label} is required`;
        continue;
      }

      if (!strVal) continue;

      if (field.type === 'email' && !EMAIL_REGEX.test(strVal)) {
        nextErrors[field.key] = 'Please enter a valid email address';
      } else if (field.type === 'phone' && !PHONE_REGEX.test(strVal)) {
        nextErrors[field.key] = 'Please enter a valid phone number';
      } else if (field.type === 'number') {
        const num = Number(strVal);
        if (Number.isNaN(num)) {
          nextErrors[field.key] = `${field.label} must be a number`;
        } else {
          if (rules.min !== undefined && rules.min !== '' && num < Number(rules.min)) {
            nextErrors[field.key] = `${field.label} must be at least ${rules.min}`;
          }
          if (rules.max !== undefined && rules.max !== '' && num > Number(rules.max)) {
            nextErrors[field.key] = `${field.label} must be at most ${rules.max}`;
          }
        }
      } else if (field.type === 'text' || field.type === 'textarea') {
        if (
          rules.minLength !== undefined &&
          rules.minLength !== '' &&
          strVal.length < Number(rules.minLength)
        ) {
          nextErrors[field.key] = `${field.label} must be at least ${rules.minLength} characters`;
        }
        if (
          rules.maxLength !== undefined &&
          rules.maxLength !== '' &&
          strVal.length > Number(rules.maxLength)
        ) {
          nextErrors[field.key] = `${field.label} must be at most ${rules.maxLength} characters`;
        }
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateClient()) return;

    if (onSubmit) {
      onSubmit({
        ticketCategoryId: selectedTicketId,
        data: values,
      });
    }
  }

  const isDisabled = !previewMode && registrationState !== 'open';
  const radiusClass =
    buttonStyle === 'pill'
      ? 'rounded-full'
      : buttonStyle === 'square'
        ? 'rounded-none'
        : 'rounded-lg';

  if (isDisabled) {
    const messages = {
      not_started: 'Registrations have not started yet.',
      closed: 'Registrations are closed for this event.',
      sold_out: 'All tickets are sold out!',
    };
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
        <p className="font-semibold text-amber-900">
          {messages[registrationState] || 'Registrations are currently unavailable.'}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      {/* Ticket Selector */}
      {tickets.length > 0 && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Select Ticket Category <span className="text-red-500">*</span>
          </label>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {tickets.map((ticket) => {
              const remaining =
                ticket.remaining ?? ticket.quantity - (ticket.registeredCount || 0);
              const soldOut = remaining <= 0;
              const selected = selectedTicketId === ticket._id;

              return (
                <button
                  key={ticket._id}
                  type="button"
                  disabled={soldOut && !previewMode}
                  onClick={() => setSelectedTicketId(ticket._id)}
                  className={`cursor-pointer rounded-lg border p-3 text-left transition-colors ${selected
                    ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-200'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                    } ${soldOut && !previewMode ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {ticket.name}
                    </span>
                    <span className="text-xs font-medium text-emerald-700">
                      {soldOut ? 'Sold out' : `${remaining} left`}
                    </span>
                  </div>
                  {ticket.description && (
                    <p className="mt-1 text-xs text-slate-500">
                      {ticket.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
          {errors.ticketCategoryId && (
            <p className="mt-1 text-xs text-red-600">{errors.ticketCategoryId}</p>
          )}
        </div>
      )}

      {/* Dynamic Fields */}
      {sortedFields.map((field) => {
        const val = values[field.key] ?? '';
        const err = errors[field.key];
        const commonInputClass = `w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 ${err
          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
          : 'border-slate-300 focus:border-blue-500 focus:ring-blue-200'
          }`;

        return (
          <div key={field.key}>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              {field.label}
              {field.required && <span className="ml-1 text-red-500">*</span>}
            </label>

            {field.type === 'textarea' ? (
              <textarea
                rows={3}
                value={val}
                placeholder={field.placeholder || ''}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                className={commonInputClass}
              />
            ) : field.type === 'dropdown' ? (
              <select
                value={val}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                className={commonInputClass}
              >
                <option value="">Select {field.label}</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : field.type === 'radio' ? (
              <div className="space-y-1.5">
                {(field.options || []).map((opt) => (
                  <label
                    key={opt}
                    className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="radio"
                      name={`dyn-${field.key}`}
                      value={opt}
                      checked={val === opt}
                      onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            ) : field.type === 'checkbox' ? (
              <div className="space-y-1.5">
                {(field.options || []).map((opt) => {
                  const checked = Array.isArray(val) && val.includes(opt);
                  return (
                    <label
                      key={opt}
                      className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleCheckboxToggle(field.key, opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <input
                type={
                  field.type === 'phone'
                    ? 'tel'
                    : field.type === 'file'
                      ? 'text'
                      : field.type
                }
                value={val}
                placeholder={
                  field.type === 'file'
                    ? field.placeholder || 'Paste file link'
                    : field.placeholder || ''
                }
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                className={commonInputClass}
              />
            )}

            {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
          </div>
        );
      })}

      <Button
        type="submit"
        loading={submitting}
        className={`w-full ${radiusClass}`}
        style={{
          backgroundColor: 'var(--primary, #2563eb)',
          borderRadius: 'var(--btn-radius, 0.5rem)',
        }}
      >
        {previewMode ? 'Test Validation (Preview)' : submitLabel}
      </Button>
    </form>
  );
}
