import { useState, useEffect } from 'react';
import { Sparkles, AlertTriangle } from 'lucide-react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Textarea from '../common/Textarea';
import Button from '../common/Button';
import ErrorBanner from '../common/ErrorBanner';

export default function ParsedResumeReviewModal({
  isOpen,
  onClose,
  draft,
  onConfirm,
  loading = false,
  error = '',
  errorDetails = [],
}) {
  const [contact, setContact] = useState({});
  const [summary, setSummary] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [experience, setExperience] = useState([]);
  const [education, setEducation] = useState([]);

  useEffect(() => {
    if (!isOpen || !draft) return;
    setContact(draft.contact || {});
    setSummary(draft.summary || '');
    setSkillsText((draft.skills || []).join(', '));
    setExperience(draft.experience || []);
    setEducation(draft.education || []);
  }, [isOpen, draft]);

  const handleConfirm = (e) => {
    e.preventDefault();
    const cleaned = {
      contact: {
        fullName: contact.fullName || null,
        email: contact.email || null,
        phone: contact.phone || null,
        location: contact.location || null,
        linkedinUrl: contact.linkedinUrl || null,
        githubUrl: contact.githubUrl || null,
        portfolioUrl: contact.portfolioUrl || null,
      },
      summary: summary.trim() || null,
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      education,
      experience,
      projects: draft?.projects || [],
    };
    onConfirm(cleaned);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title="Review AI-Parsed Resume Draft"
      subtitle="Verify and edit extracted fields before saving. Nothing is saved until you click Confirm & Save."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="parsed-resume-form" loading={loading}>
            Confirm & Save
          </Button>
        </>
      }
    >
      <form id="parsed-resume-form" onSubmit={handleConfirm} className="space-y-5">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong className="font-semibold">Human Review Required:</strong> AI extraction may contain errors or omissions. Review all fields carefully before confirming.
          </span>
        </div>

        <ErrorBanner message={error} details={errorDetails} />

        <div>
          <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-500" />
            Contact Information
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name"
              value={contact.fullName || ''}
              onChange={(e) => setContact((c) => ({ ...c, fullName: e.target.value }))}
            />
            <Input
              label="Email"
              value={contact.email || ''}
              onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
            />
            <Input
              label="Phone"
              value={contact.phone || ''}
              onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))}
            />
            <Input
              label="Location"
              value={contact.location || ''}
              onChange={(e) => setContact((c) => ({ ...c, location: e.target.value }))}
            />
          </div>
        </div>

        <Textarea
          label="Summary"
          rows={3}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />

        <Textarea
          label="Skills (comma-separated)"
          rows={2}
          value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
        />

        {experience.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2">Experience ({experience.length})</h4>
            <div className="space-y-2">
              {experience.map((exp, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                  <p className="font-medium text-slate-900">
                    {exp.title} — {exp.company}
                  </p>
                  <p className="text-xs text-slate-500">
                    {exp.startDate || '?'} – {exp.endDate || 'Present'}
                  </p>
                  {exp.highlights?.length > 0 && (
                    <ul className="mt-1.5 list-disc list-inside text-xs text-slate-600 space-y-0.5">
                      {exp.highlights.slice(0, 4).map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {education.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2">Education ({education.length})</h4>
            <div className="space-y-2">
              {education.map((edu, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                  <p className="font-medium text-slate-900">{edu.institution}</p>
                  <p className="text-xs text-slate-600">
                    {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(' · ')}
                    {(edu.startDate || edu.endDate) && ` (${edu.startDate || '?'} – ${edu.endDate || '?'})`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
