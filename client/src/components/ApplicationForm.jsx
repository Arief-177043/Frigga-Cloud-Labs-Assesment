import { useEffect, useRef, useState } from 'react';
import api, { parseError } from '../api/client.js';
import { STATUSES, toDateInput } from './constants.js';

const emptyForm = () => ({ company: '', role: '', status: 'Applied', appliedDate: toDateInput(new Date()), location: '', jobLink: '', salary: '', notes: '' });

// Client-side checks give instant feedback; the server re-validates everything.
function validate(values) {
  const errors = {};
  if (!values.company.trim()) errors.company = 'Enter the company name.';
  if (!values.role.trim()) errors.role = 'Enter the role you applied for.';
  if (values.jobLink && !/^https?:\/\/\S+$/i.test(values.jobLink.trim())) errors.jobLink = 'Link must start with http:// or https://';
  if (values.salary !== '' && (Number.isNaN(Number(values.salary)) || Number(values.salary) < 0)) errors.salary = 'Salary must be a positive number.';
  return errors;
}

export default function ApplicationForm({ application, onClose, onSaved }) {
  const isEdit = Boolean(application);
  const [values, setValues] = useState(
    isEdit
      ? {
          company: application.company,
          role: application.role,
          status: application.status,
          appliedDate: toDateInput(application.appliedDate),
          location: application.location || '',
          jobLink: application.jobLink || '',
          salary: application.salary ?? '',
          notes: application.notes || '',
        }
      : emptyForm()
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const firstField = useRef(null);

  // Focus the first field on open and close on Escape.
  useEffect(() => {
    firstField.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;

    const payload = { ...values, salary: values.salary === '' ? '' : Number(values.salary) };
    setSaving(true);
    try {
      if (isEdit) await api.put(`/applications/${application._id}`, payload);
      else await api.post('/applications', payload);
      onSaved();
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      setErrors(fieldErrors);
      setFormError(message);
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, input) => (
    <div className={`field ${errors[name] ? 'has-error' : ''}`}>
      <label htmlFor={`f-${name}`}>{label}</label>
      {input}
      {errors[name] && <p className="field-error" id={`f-${name}-err`}>{errors[name]}</p>}
    </div>
  );

  const common = (name) => ({ id: `f-${name}`, value: values[name], onChange: set(name), 'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `f-${name}-err` : undefined });

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <h2 id="form-title">{isEdit ? 'Edit application' : 'Add application'}</h2>
        <form onSubmit={submit} noValidate>
          <div className="grid-2">
            {field('company', 'Company', <input {...common('company')} ref={firstField} maxLength={100} />)}
            {field('role', 'Role', <input {...common('role')} maxLength={100} />)}
            {field('status', 'Stage', (
              <select {...common('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
            ))}
            {field('appliedDate', 'Date applied', <input type="date" {...common('appliedDate')} />)}
            {field('location', 'Location', <input {...common('location')} maxLength={100} placeholder="City or Remote" />)}
            {field('salary', 'Salary (optional)', <input type="number" min="0" {...common('salary')} />)}
          </div>
          {field('jobLink', 'Job posting link (optional)', <input type="url" {...common('jobLink')} placeholder="https://" />)}
          {field('notes', 'Notes (optional)', <textarea rows="3" maxLength={1000} {...common('notes')} />)}

          {formError && <p className="banner error" role="alert">{formError}</p>}

          <div className="dialog-actions">
            <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
