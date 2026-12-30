import { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Select from '../common/Select';
import Textarea from '../common/Textarea';
import Button from '../common/Button';
import ErrorBanner from '../common/ErrorBanner';
import { INTERVIEW_TYPES, COMMON_TIMEZONES } from '../../utils/constants';
import { getBrowserTimezone, toDateTimeLocalValue, localInputToUtcIso } from '../../utils/dateUtils';

export default function InterviewFormModal({
  isOpen,
  onClose,
  mode = 'create', // 'create' | 'reschedule'
  applicationId,
  initialInterview = null,
  staffOptions = [],
  onSubmit,
  loading = false,
  error = '',
  errorDetails = [],
  fieldErrors = {},
}) {
  const defaultTz = getBrowserTimezone();
  const [form, setForm] = useState({
    round: 1,
    title: '',
    interviewType: 'video',
    startLocal: '',
    endLocal: '',
    timezone: defaultTz,
    meetingLinkOrLocation: '',
    notes: '',
    interviewerIds: [],
  });
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setLocalError('');
    if (mode === 'reschedule' && initialInterview) {
      setForm({
        round: initialInterview.round || 1,
        title: initialInterview.title || '',
        interviewType: initialInterview.interviewType || 'video',
        startLocal: toDateTimeLocalValue(initialInterview.scheduledStartUtc),
        endLocal: toDateTimeLocalValue(initialInterview.scheduledEndUtc),
        timezone: initialInterview.timezone || defaultTz,
        meetingLinkOrLocation: initialInterview.meetingLinkOrLocation || '',
        notes: initialInterview.notes || '',
        interviewerIds: (initialInterview.interviewers || []).map((i) => i.id || i._id || i),
      });
    } else {
      setForm({
        round: 1,
        title: '',
        interviewType: 'video',
        startLocal: '',
        endLocal: '',
        timezone: defaultTz,
        meetingLinkOrLocation: '',
        notes: '',
        interviewerIds: [],
      });
    }
  }, [isOpen, mode, initialInterview, defaultTz]);

  const toggleInterviewer = (id) => {
    setForm((prev) => ({
      ...prev,
      interviewerIds: prev.interviewerIds.includes(id)
        ? prev.interviewerIds.filter((x) => x !== id)
        : [...prev.interviewerIds, id],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    const startUtc = localInputToUtcIso(form.startLocal);
    const endUtc = localInputToUtcIso(form.endLocal);
    if (!startUtc || !endUtc) {
      setLocalError('Please provide both start and end date/time.');
      return;
    }
    if (new Date(endUtc) <= new Date(startUtc)) {
      setLocalError('End time must be after start time.');
      return;
    }

    if (mode === 'reschedule') {
      onSubmit({
        scheduledStartUtc: startUtc,
        scheduledEndUtc: endUtc,
        timezone: form.timezone,
        meetingLinkOrLocation: form.meetingLinkOrLocation.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });
      return;
    }

    if (!form.interviewerIds.length) {
      setLocalError('Select at least one interviewer.');
      return;
    }

    onSubmit({
      applicationId,
      round: Number(form.round) || 1,
      title: form.title.trim(),
      interviewType: form.interviewType,
      scheduledStartUtc: startUtc,
      scheduledEndUtc: endUtc,
      timezone: form.timezone,
      meetingLinkOrLocation: form.meetingLinkOrLocation.trim() || undefined,
      notes: form.notes.trim() || undefined,
      interviewerIds: form.interviewerIds,
    });
  };

  const tzOptions = COMMON_TIMEZONES.includes(form.timezone)
    ? COMMON_TIMEZONES
    : [form.timezone, ...COMMON_TIMEZONES];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={mode === 'reschedule' ? 'Reschedule Interview' : 'Schedule Interview'}
      subtitle="Times are stored in UTC and displayed in the selected IANA timezone. Scheduling conflicts are checked automatically."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="interview-form" loading={loading}>
            {mode === 'reschedule' ? 'Save New Time' : 'Schedule Interview'}
          </Button>
        </>
      }
    >
      <form id="interview-form" onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner
          title={error?.toLowerCase().includes('conflict') ? 'Scheduling Conflict Detected' : undefined}
          message={error || localError}
          details={errorDetails}
        />

        {mode === 'create' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Round"
              name="round"
              type="number"
              min={1}
              max={20}
              required
              value={form.round}
              onChange={(e) => setForm((p) => ({ ...p, round: e.target.value }))}
              error={fieldErrors.round}
            />
            <Input
              label="Interview Title"
              name="title"
              required
              wrapperClassName="sm:col-span-2"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Technical Screen - Round 1"
              error={fieldErrors.title}
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {mode === 'create' && (
            <Select
              label="Interview Type"
              name="interviewType"
              value={form.interviewType}
              onChange={(e) => setForm((p) => ({ ...p, interviewType: e.target.value }))}
              options={INTERVIEW_TYPES}
              error={fieldErrors.interviewType}
            />
          )}
          <Select
            label="IANA Timezone"
            name="timezone"
            required
            value={form.timezone}
            onChange={(e) => setForm((p) => ({ ...p, timezone: e.target.value }))}
            options={tzOptions}
            error={fieldErrors.timezone}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Start Date & Time"
            name="startLocal"
            type="datetime-local"
            required
            value={form.startLocal}
            onChange={(e) => setForm((p) => ({ ...p, startLocal: e.target.value }))}
            error={fieldErrors.scheduledStartUtc}
          />
          <Input
            label="End Date & Time"
            name="endLocal"
            type="datetime-local"
            required
            value={form.endLocal}
            onChange={(e) => setForm((p) => ({ ...p, endLocal: e.target.value }))}
            error={fieldErrors.scheduledEndUtc}
          />
        </div>

        <Input
          label="Meeting Link or Location"
          name="meetingLinkOrLocation"
          value={form.meetingLinkOrLocation}
          onChange={(e) => setForm((p) => ({ ...p, meetingLinkOrLocation: e.target.value }))}
          placeholder="https://meet.google.com/... or Room 4B"
          error={fieldErrors.meetingLinkOrLocation}
        />

        {mode === 'create' && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Assigned Interviewers <span className="text-rose-500">*</span>
            </label>
            <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-300 divide-y divide-slate-100">
              {staffOptions.length === 0 ? (
                <p className="p-3 text-sm text-slate-500">No staff members available.</p>
              ) : (
                staffOptions.map((person) => (
                  <label
                    key={person.id}
                    className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form.interviewerIds.includes(person.id)}
                      onChange={() => toggleInterviewer(person.id)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="font-medium text-slate-800">
                      {person.firstName} {person.lastName}
                    </span>
                    <span className="text-xs text-slate-500 ml-auto">{person.role}</span>
                  </label>
                ))
              )}
            </div>
            {fieldErrors.interviewerIds && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.interviewerIds}</p>
            )}
          </div>
        )}

        <Textarea
          label="Notes"
          name="notes"
          rows={3}
          value={form.notes}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          placeholder="Agenda, preparation tips, or internal notes..."
          error={fieldErrors.notes}
        />
      </form>
    </Modal>
  );
}
