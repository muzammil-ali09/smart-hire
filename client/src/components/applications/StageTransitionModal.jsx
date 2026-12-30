import { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Select from '../common/Select';
import Textarea from '../common/Textarea';
import Button from '../common/Button';
import ErrorBanner from '../common/ErrorBanner';
import StageBadge from './StageBadge';
import { APPLICATION_STAGES } from '../../utils/constants';
import { canOverrideStage, getAllowedNextStages } from '../../utils/permissions';

export default function StageTransitionModal({
  isOpen,
  onClose,
  application,
  userRole,
  onSubmit,
  loading = false,
  error = '',
  errorDetails = [],
  fieldErrors = {},
}) {
  const currentStage = application?.stage;
  const allowOverride = canOverrideStage(userRole);
  const allowedNext = getAllowedNextStages(currentStage, userRole);

  const [override, setOverride] = useState(false);
  const [newStage, setNewStage] = useState('');
  const [notes, setNotes] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setOverride(false);
    setNotes('');
    setLocalError('');
    setNewStage(allowedNext[0] || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentStage]);

  const stageOptions = override
    ? APPLICATION_STAGES.filter((s) => s !== currentStage)
    : allowedNext;

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    if (!newStage) {
      setLocalError('Please select a target stage.');
      return;
    }
    if (override && !notes.trim()) {
      setLocalError('Notes are required when overriding a pipeline transition.');
      return;
    }
    onSubmit({
      newStage,
      notes: notes.trim() || undefined,
      override: override || undefined,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Update Application Stage"
      subtitle="All stage transitions are permanently recorded in the application history."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="stage-transition-form"
            loading={loading}
            disabled={stageOptions.length === 0}
          >
            Update Stage
          </Button>
        </>
      }
    >
      <form id="stage-transition-form" onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error || localError} details={errorDetails} />

        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span>Current stage:</span>
          <StageBadge stage={currentStage} />
        </div>

        {allowOverride && (
          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={override}
              onChange={(e) => {
                const next = e.target.checked;
                setOverride(next);
                const opts = next
                  ? APPLICATION_STAGES.filter((s) => s !== currentStage)
                  : allowedNext;
                setNewStage(opts[0] || '');
              }}
              className="mt-0.5 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
            />
            <span className="text-xs text-amber-800">
              <strong className="font-semibold">Admin/HR Override:</strong> Bypass standard pipeline order. Requires justification notes and is audit logged.
            </span>
          </label>
        )}

        {stageOptions.length === 0 ? (
          <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
            No standard transitions are available from <strong>{currentStage}</strong>.
            {allowOverride ? ' Enable override above to reopen or move this application.' : ''}
          </p>
        ) : (
          <Select
            label="New Stage"
            name="newStage"
            required
            value={newStage}
            onChange={(e) => setNewStage(e.target.value)}
            options={stageOptions.map((s) => ({ value: s, label: s }))}
            error={fieldErrors.newStage}
          />
        )}

        <Textarea
          label={override ? 'Override Justification Notes (Required)' : 'Notes (Optional)'}
          name="notes"
          required={override}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add context for this stage change..."
          error={fieldErrors.notes}
        />
      </form>
    </Modal>
  );
}
