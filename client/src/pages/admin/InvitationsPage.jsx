import { useEffect, useState } from 'react';
import { MailPlus, Ban } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/axiosInstance';
import { useAppDispatch } from '../../app/hooks';
import { showToast } from '../../features/ui/uiSlice';
import { STAFF_ROLES, ROLE_LABELS, formatLabel } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';

const STATUS_BADGE = {
  pending: 'amber',
  accepted: 'green',
  revoked: 'rose',
  expired: 'slate',
};

export default function InvitationsPage() {
  const dispatch = useAppDispatch();
  const [invitations, setInvitations] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ email: '', role: 'recruiter', department: '' });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createErrorDetails, setCreateErrorDetails] = useState([]);
  const [createFieldErrors, setCreateFieldErrors] = useState({});

  const load = (p = page) => {
    setLoading(true);
    setError('');
    authApi
      .listInvitations({ page: p, limit: 15 })
      .then((res) => {
        setInvitations(res.data || []);
        setMeta(res.meta || null);
      })
      .catch((err) => setError(extractApiError(err, 'Failed to load invitations.').message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    setCreateErrorDetails([]);
    setCreateFieldErrors({});
    try {
      await authApi.createInvitation({
        email: form.email.trim(),
        role: form.role,
        department: form.department.trim() || undefined,
      });
      dispatch(showToast({ type: 'success', title: 'Invitation sent', message: `Staff invite created for ${form.email}.` }));
      setCreateOpen(false);
      setForm({ email: '', role: 'recruiter', department: '' });
      load(1);
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setCreateError(apiErr.message);
      setCreateErrorDetails(apiErr.details || []);
      setCreateFieldErrors(apiErr.fieldErrors || {});
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id) => {
    try {
      await authApi.revokeInvitation(id);
      dispatch(showToast({ type: 'info', title: 'Invitation revoked' }));
      load(page);
    } catch (err) {
      dispatch(
        showToast({
          type: 'error',
          title: 'Revoke failed',
          message: extractApiError(err, { action: 'delete' }).message,
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff Invitations</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Issue single-use, expiring invitations for internal staff accounts.
          </p>
        </div>
        <Button
          icon={MailPlus}
          onClick={() => {
            setCreateError('');
            setCreateErrorDetails([]);
            setCreateFieldErrors({});
            setCreateOpen(true);
          }}
        >
          Invite Staff
        </Button>
      </div>

      <ErrorBanner message={error} onRetry={() => load(page)} />

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading invitations..." />
        </div>
      ) : invitations.length === 0 ? (
        <EmptyState
          icon={MailPlus}
          title="No invitations issued"
          description="Invite admins, HR managers, recruiters, or hiring managers."
        />
      ) : (
        <>
          <Card padding="p-0" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Expires</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {invitations.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-medium text-slate-900">{inv.email}</td>
                      <td className="px-5 py-3.5 text-slate-600">{ROLE_LABELS[inv.role] || inv.role}</td>
                      <td className="px-5 py-3.5 text-slate-600">{inv.department || '—'}</td>
                      <td className="px-5 py-3.5">
                        <Badge variant={STATUS_BADGE[inv.status] || 'slate'}>{formatLabel(inv.status)}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">{formatDate(inv.expiresAt)}</td>
                      <td className="px-5 py-3.5 text-right">
                        {inv.status === 'pending' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50"
                            icon={Ban}
                            onClick={() => handleRevoke(inv.id)}
                          >
                            Revoke
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Invite Staff Member"
        subtitle="Candidate accounts cannot be created through staff invitations."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button type="submit" form="invite-form" loading={creating}>
              Send Invitation
            </Button>
          </>
        }
      >
        <form id="invite-form" onSubmit={handleCreate} className="space-y-4">
          <ErrorBanner message={createError} details={createErrorDetails} />
          <Input
            label="Staff Email"
            name="email"
            type="email"
            required
            value={form.email}
            onChange={(e) => {
              setForm((p) => ({ ...p, email: e.target.value }));
              if (createFieldErrors.email) setCreateFieldErrors((p) => ({ ...p, email: undefined }));
            }}
            placeholder="colleague@company.com"
            error={createFieldErrors.email}
          />
          <Select
            label="Role"
            name="role"
            required
            value={form.role}
            onChange={(e) => {
              setForm((p) => ({ ...p, role: e.target.value }));
              if (createFieldErrors.role) setCreateFieldErrors((p) => ({ ...p, role: undefined }));
            }}
            options={STAFF_ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
            error={createFieldErrors.role}
          />
          <Input
            label="Department (Optional)"
            name="department"
            value={form.department}
            onChange={(e) => {
              setForm((p) => ({ ...p, department: e.target.value }));
              if (createFieldErrors.department) setCreateFieldErrors((p) => ({ ...p, department: undefined }));
            }}
            placeholder="e.g. Talent Acquisition"
            error={createFieldErrors.department}
          />
        </form>
      </Modal>
    </div>
  );
}
