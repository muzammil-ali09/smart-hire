import { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Select from '../common/Select';
import Textarea from '../common/Textarea';
import Button from '../common/Button';
import ErrorBanner from '../common/ErrorBanner';
import { FEEDBACK_RECOMMENDATIONS } from '../../utils/constants';

export default function FeedbackFormModal({
  isOpen,
  onClose,
  initialFeedback = null,
  onSubmit,
  loading = false,
  error = '',
  errorDetails = [],
  fieldErrors = {},
}) {
  const [form, setForm] = useState({
    rating: 3,
    recommendation: 'neutral',
    technicalScore: '',
    communicationScore: '',
    strengths: '',
    concerns: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      rating: initialFeedback?.rating ?? 3,
      recommendation: initialFeedback?.recommendation || 'neutral',
      technicalScore: initialFeedback?.technicalScore ?? '',
      communicationScore: initialFeedback?.communicationScore ?? '',
      strengths: initialFeedback?.strengths || '',
      concerns: initialFeedback?.concerns || '',
    });
  }, [isOpen, initialFeedback]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      rating: Number(form.rating),
      recommendation: form.recommendation,
      technicalScore: form.technicalScore !== '' ? Number(form.technicalScore) : undefined,
      communicationScore:
        form.communicationScore !== '' ? Number(form.communicationScore) : undefined,
      strengths: form.strengths.trim() || undefined,
      concerns: form.concerns.trim() || undefined,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Submit Interview Feedback"
      subtitle="Only assigned interviewers can submit or update their evaluation."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="feedback-form" loading={loading}>
            Save Feedback
          </Button>
        </>
      }
    >
      <form id="feedback-form" onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} details={errorDetails} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Overall Rating (1–5)"
            name="rating"
            required
            value={form.rating}
            onChange={(e) => setForm((p) => ({ ...p, rating: e.target.value }))}
            options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} / 5` }))}
            error={fieldErrors.rating}
          />
          <Select
            label="Recommendation"
            name="recommendation"
            required
            value={form.recommendation}
            onChange={(e) => setForm((p) => ({ ...p, recommendation: e.target.value }))}
            options={FEEDBACK_RECOMMENDATIONS}
            error={fieldErrors.recommendation}
          />
          <Select
            label="Technical Score (Optional)"
            name="technicalScore"
            placeholder="Not scored"
            value={form.technicalScore}
            onChange={(e) => setForm((p) => ({ ...p, technicalScore: e.target.value }))}
            options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} / 5` }))}
            error={fieldErrors.technicalScore}
          />
          <Select
            label="Communication Score (Optional)"
            name="communicationScore"
            placeholder="Not scored"
            value={form.communicationScore}
            onChange={(e) => setForm((p) => ({ ...p, communicationScore: e.target.value }))}
            options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} / 5` }))}
            error={fieldErrors.communicationScore}
          />
        </div>

        <Textarea
          label="Strengths"
          name="strengths"
          rows={3}
          value={form.strengths}
          onChange={(e) => setForm((p) => ({ ...p, strengths: e.target.value }))}
          placeholder="Key strengths observed during the interview..."
          error={fieldErrors.strengths}
        />

        <Textarea
          label="Concerns / Areas to Probe"
          name="concerns"
          rows={3}
          value={form.concerns}
          onChange={(e) => setForm((p) => ({ ...p, concerns: e.target.value }))}
          placeholder="Any risks, gaps, or follow-up questions..."
          error={fieldErrors.concerns}
        />
      </form>
    </Modal>
  );
}
