import { useEffect, useState } from 'react';
import { candidatesApi } from '../../api/candidatesApi';
import { aiApi } from '../../api/aiApi';
import { extractApiError } from '../../api/axiosInstance';
import { useAppDispatch } from '../../app/hooks';
import { showToast } from '../../features/ui/uiSlice';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import CvUploadCard from '../../components/candidates/CvUploadCard';
import ParsedResumeReviewModal from '../../components/candidates/ParsedResumeReviewModal';

export default function CandidateProfilePage() {
  const dispatch = useAppDispatch();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingCv, setDeletingCv] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});

  const [parsing, setParsing] = useState(false);
  const [parsedDraft, setParsedDraft] = useState(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [parseError, setParseError] = useState('');
  const [parseErrorDetails, setParseErrorDetails] = useState([]);

  const [form, setForm] = useState({
    headline: '',
    summary: '',
    phone: '',
    location: '',
    yearsOfExperience: '',
    skillsText: '',
    linkedinUrl: '',
    githubUrl: '',
    portfolioUrl: '',
  });

  const hydrate = (prof) => {
    setProfile(prof);
    setForm({
      headline: prof?.headline || '',
      summary: prof?.summary || '',
      phone: prof?.phone || '',
      location: prof?.location || '',
      yearsOfExperience: prof?.yearsOfExperience ?? '',
      skillsText: (prof?.skills || []).join(', '),
      linkedinUrl: prof?.linkedinUrl || '',
      githubUrl: prof?.githubUrl || '',
      portfolioUrl: prof?.portfolioUrl || '',
    });
  };

  useEffect(() => {
    candidatesApi
      .getMyProfile()
      .then((res) => hydrate(res.data?.profile))
      .catch((err) => setError(extractApiError(err, 'Failed to load profile.').message))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setErrorDetails([]);
    setFieldErrors({});
    try {
      const payload = {
        headline: form.headline.trim() || undefined,
        summary: form.summary.trim() || undefined,
        phone: form.phone.trim() || undefined,
        location: form.location.trim() || undefined,
        yearsOfExperience: form.yearsOfExperience !== '' ? Number(form.yearsOfExperience) : undefined,
        skills: form.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        linkedinUrl: form.linkedinUrl.trim() || undefined,
        githubUrl: form.githubUrl.trim() || undefined,
        portfolioUrl: form.portfolioUrl.trim() || undefined,
      };
      const res = await candidatesApi.updateMyProfile(payload);
      hydrate(res.data?.profile);
      dispatch(showToast({ type: 'success', title: 'Profile saved' }));
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setError(apiErr.message);
      setErrorDetails(apiErr.details || []);
      setFieldErrors(apiErr.fieldErrors || {});
    } finally {
      setSaving(false);
    }
  };

  const handleUploadCv = async (file) => {
    setUploading(true);
    setError('');
    setErrorDetails([]);
    try {
      const res = await candidatesApi.uploadMyCv(file);
      setProfile((p) => ({ ...p, cv: res.data?.cv }));
      dispatch(showToast({ type: 'success', title: 'CV uploaded', message: res.data?.cv?.originalName }));
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setError(apiErr.message);
      setErrorDetails(apiErr.details || []);
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadCv = async () => {
    try {
      const res = await candidatesApi.getMyCvDownloadUrl();
      if (res.data?.url) window.open(res.data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      dispatch(showToast({ type: 'error', title: 'Download failed', message: extractApiError(err).message }));
    }
  };

  const handleDeleteCv = async () => {
    setDeletingCv(true);
    try {
      await candidatesApi.deleteMyCv();
      setProfile((p) => ({ ...p, cv: null }));
      setDeleteDialogOpen(false);
      dispatch(showToast({ type: 'info', title: 'CV removed from profile' }));
    } catch (err) {
      dispatch(
        showToast({
          type: 'error',
          title: 'Failed to remove CV',
          message: extractApiError(err, { action: 'delete' }).message,
        })
      );
    } finally {
      setDeletingCv(false);
    }
  };

  const handleAiParse = async () => {
    if (!profile?.cv?.fileKey) return;
    setParsing(true);
    setParseError('');
    setParseErrorDetails([]);
    try {
      const res = await aiApi.parseResume({
        cvFileKey: profile.cv.fileKey,
        candidateProfileId: profile.id,
      });
      setParsedDraft(res.data?.parsedResume);
      setReviewOpen(true);
    } catch (err) {
      dispatch(
        showToast({
          type: 'error',
          title: 'AI Parsing Unavailable',
          message: extractApiError(err).message,
        })
      );
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmParsed = async (cleaned) => {
    setConfirming(true);
    setParseError('');
    setParseErrorDetails([]);
    try {
      await aiApi.confirmResume({
        candidateProfileId: profile.id,
        parsedResume: cleaned,
      });
      setReviewOpen(false);
      const refreshed = await candidatesApi.getMyProfile();
      hydrate(refreshed.data?.profile);
      dispatch(showToast({ type: 'success', title: 'Parsed resume saved', message: 'Your confirmed resume data has been stored.' }));
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setParseError(apiErr.message);
      setParseErrorDetails(apiErr.details || []);
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading your profile..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Candidate Profile &amp; CV</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Keep your profile and resume up to date before applying to jobs.
        </p>
      </div>

      <ErrorBanner message={error} details={errorDetails} />

      <CvUploadCard
        cv={profile?.cv}
        uploading={uploading}
        parsing={parsing}
        onUpload={handleUploadCv}
        onDownload={handleDownloadCv}
        onDelete={() => setDeleteDialogOpen(true)}
        onParse={handleAiParse}
      />

      <Card>
        <h3 className="text-base font-semibold text-slate-900 mb-4">Profile Details</h3>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Headline"
              value={form.headline}
              onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
              placeholder="e.g. Full-Stack JavaScript Engineer"
              error={fieldErrors.headline}
            />
            <Input
              label="Location"
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              placeholder="e.g. Lahore, Pakistan"
              error={fieldErrors.location}
            />
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              error={fieldErrors.phone}
            />
            <Input
              label="Years of Experience"
              type="number"
              min={0}
              max={60}
              value={form.yearsOfExperience}
              onChange={(e) => setForm((p) => ({ ...p, yearsOfExperience: e.target.value }))}
              error={fieldErrors.yearsOfExperience}
            />
          </div>

          <Textarea
            label="Professional Summary"
            rows={4}
            value={form.summary}
            onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
            error={fieldErrors.summary}
          />

          <Input
            label="Skills (comma-separated)"
            value={form.skillsText}
            onChange={(e) => setForm((p) => ({ ...p, skillsText: e.target.value }))}
            placeholder="React, Node.js, MongoDB, Tailwind CSS"
            error={fieldErrors.skills}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="LinkedIn URL"
              value={form.linkedinUrl}
              onChange={(e) => setForm((p) => ({ ...p, linkedinUrl: e.target.value }))}
              error={fieldErrors.linkedinUrl}
            />
            <Input
              label="GitHub URL"
              value={form.githubUrl}
              onChange={(e) => setForm((p) => ({ ...p, githubUrl: e.target.value }))}
              error={fieldErrors.githubUrl}
            />
            <Input
              label="Portfolio URL"
              value={form.portfolioUrl}
              onChange={(e) => setForm((p) => ({ ...p, portfolioUrl: e.target.value }))}
              error={fieldErrors.portfolioUrl}
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      <ParsedResumeReviewModal
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
        draft={parsedDraft}
        onConfirm={handleConfirmParsed}
        loading={confirming}
        error={parseError}
        errorDetails={parseErrorDetails}
      />

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteCv}
        loading={deletingCv}
        title="Remove CV from profile?"
        message="This removes the CV from your profile. Previously submitted applications keep their historical CV snapshot."
        confirmLabel="Remove CV"
      />
    </div>
  );
}
