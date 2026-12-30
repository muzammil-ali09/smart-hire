import { useState, useEffect } from 'react';
import Input from '../common/Input';
import Select from '../common/Select';
import Textarea from '../common/Textarea';
import Button from '../common/Button';
import { WORK_MODES, EMPLOYMENT_TYPES, EXPERIENCE_LEVELS } from '../../utils/constants';

const EMPTY = {
  title: '',
  department: '',
  location: '',
  workMode: 'onsite',
  employmentType: 'full_time',
  experienceLevel: 'mid',
  description: '',
  requirementsText: '',
  skillsText: '',
  openings: 1,
  applicationDeadline: '',
  salaryMin: '',
  salaryMax: '',
  salaryCurrency: 'USD',
  salaryIsPublic: false,
  hiringManagerId: '',
};

export default function JobForm({
  initialData,
  staffOptions = [],
  onSubmit,
  loading,
  submitLabel = 'Save Job',
  fieldErrors = {},
}) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (!initialData) return;
    setForm({
      title: initialData.title || '',
      department: initialData.department || '',
      location: initialData.location || '',
      workMode: initialData.workMode || 'onsite',
      employmentType: initialData.employmentType || 'full_time',
      experienceLevel: initialData.experienceLevel || 'mid',
      description: initialData.description || '',
      requirementsText: (initialData.requirements || []).join('\n'),
      skillsText: (initialData.skills || []).join(', '),
      openings: initialData.openings ?? 1,
      applicationDeadline: initialData.applicationDeadline
        ? String(initialData.applicationDeadline).slice(0, 10)
        : '',
      salaryMin: initialData.salaryRange?.min ?? '',
      salaryMax: initialData.salaryRange?.max ?? '',
      salaryCurrency: initialData.salaryRange?.currency || 'USD',
      salaryIsPublic: Boolean(initialData.salaryRange?.isPublic),
      hiringManagerId: initialData.hiringManagerId?.id || initialData.hiringManagerId || '',
    });
  }, [initialData]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      title: form.title.trim(),
      department: form.department.trim(),
      location: form.location.trim(),
      workMode: form.workMode,
      employmentType: form.employmentType,
      experienceLevel: form.experienceLevel,
      description: form.description.trim(),
      requirements: form.requirementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      skills: form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      openings: Number(form.openings) || 1,
      applicationDeadline: form.applicationDeadline ? new Date(form.applicationDeadline).toISOString() : undefined,
      salaryRange: {
        min: form.salaryMin !== '' ? Number(form.salaryMin) : undefined,
        max: form.salaryMax !== '' ? Number(form.salaryMax) : undefined,
        currency: form.salaryCurrency || 'USD',
        isPublic: form.salaryIsPublic,
      },
    };
    if (form.hiringManagerId) {
      payload.hiringManagerId = form.hiringManagerId;
    }
    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Job Title"
          name="title"
          required
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="e.g. Senior Backend Engineer"
          error={fieldErrors.title}
        />
        <Input
          label="Department"
          name="department"
          required
          value={form.department}
          onChange={(e) => set('department', e.target.value)}
          placeholder="e.g. Engineering"
          error={fieldErrors.department}
        />
        <Input
          label="Location"
          name="location"
          required
          value={form.location}
          onChange={(e) => set('location', e.target.value)}
          placeholder="e.g. New York, NY / Remote"
          error={fieldErrors.location}
        />
        <Select
          label="Work Mode"
          name="workMode"
          value={form.workMode}
          onChange={(e) => set('workMode', e.target.value)}
          options={WORK_MODES}
          error={fieldErrors.workMode}
        />
        <Select
          label="Employment Type"
          name="employmentType"
          required
          value={form.employmentType}
          onChange={(e) => set('employmentType', e.target.value)}
          options={EMPLOYMENT_TYPES}
          error={fieldErrors.employmentType}
        />
        <Select
          label="Experience Level"
          name="experienceLevel"
          value={form.experienceLevel}
          onChange={(e) => set('experienceLevel', e.target.value)}
          options={EXPERIENCE_LEVELS}
          error={fieldErrors.experienceLevel}
        />
        <Input
          label="Openings"
          name="openings"
          type="number"
          min={1}
          max={1000}
          value={form.openings}
          onChange={(e) => set('openings', e.target.value)}
          error={fieldErrors.openings}
        />
        <Input
          label="Application Deadline"
          name="applicationDeadline"
          type="date"
          value={form.applicationDeadline}
          onChange={(e) => set('applicationDeadline', e.target.value)}
          error={fieldErrors.applicationDeadline}
        />
      </div>

      {staffOptions.length > 0 && (
        <Select
          label="Hiring Manager"
          name="hiringManagerId"
          placeholder="Select hiring manager (optional)"
          value={form.hiringManagerId}
          onChange={(e) => set('hiringManagerId', e.target.value)}
          options={staffOptions.map((u) => ({
            value: u.id,
            label: `${u.firstName} ${u.lastName} (${u.email})`,
          }))}
          error={fieldErrors.hiringManagerId}
        />
      )}

      <Textarea
        label="Job Description"
        name="description"
        required
        rows={6}
        value={form.description}
        onChange={(e) => set('description', e.target.value)}
        placeholder="Describe the role, responsibilities, and team..."
        hint="Minimum 20 characters."
        error={fieldErrors.description}
      />

      <Textarea
        label="Requirements"
        name="requirementsText"
        rows={4}
        value={form.requirementsText}
        onChange={(e) => set('requirementsText', e.target.value)}
        placeholder="One requirement per line..."
        hint="Enter each requirement on a new line."
        error={fieldErrors.requirements}
      />

      <Input
        label="Required Skills"
        name="skillsText"
        value={form.skillsText}
        onChange={(e) => set('skillsText', e.target.value)}
        placeholder="Node.js, MongoDB, React, TypeScript"
        hint="Comma-separated list of skills."
        error={fieldErrors.skills}
      />

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Compensation Range</h3>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.salaryIsPublic}
              onChange={(e) => set('salaryIsPublic', e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Display publicly on job board
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Minimum"
            name="salaryMin"
            type="number"
            min={0}
            value={form.salaryMin}
            onChange={(e) => set('salaryMin', e.target.value)}
            placeholder="80000"
            error={fieldErrors['salaryRange.min']}
          />
          <Input
            label="Maximum"
            name="salaryMax"
            type="number"
            min={0}
            value={form.salaryMax}
            onChange={(e) => set('salaryMax', e.target.value)}
            placeholder="120000"
            error={fieldErrors['salaryRange.max']}
          />
          <Input
            label="Currency"
            name="salaryCurrency"
            value={form.salaryCurrency}
            onChange={(e) => set('salaryCurrency', e.target.value.toUpperCase())}
            placeholder="USD"
            maxLength={3}
            error={fieldErrors['salaryRange.currency']}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={loading} size="lg">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
