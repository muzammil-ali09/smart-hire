import { useEffect, useState, useCallback } from 'react';
import { Users } from 'lucide-react';
import { usersApi } from '../../api/usersApi';
import { extractApiError } from '../../api/axiosInstance';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { selectCurrentUser } from '../../features/auth/authSlice';
import { showToast } from '../../features/ui/uiSlice';
import { canManageUsers } from '../../utils/permissions';
import { ROLES, ROLE_LABELS, USER_STATUSES, formatLabel } from '../../utils/constants';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';

const STATUS_BADGE = {
  active: 'green',
  suspended: 'amber',
  deactivated: 'rose',
};

export default function UsersManagementPage() {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  const isAdmin = canManageUsers(currentUser?.role);

  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(
    (p = page, search = q, r = roleFilter, st = statusFilter) => {
      setLoading(true);
      setError('');
      const params = { page: p, limit: 15 };
      if (search) params.q = search;
      if (r) params.role = r;
      if (st) params.status = st;

      usersApi
        .list(params)
        .then((res) => {
          setUsers(res.data || []);
          setMeta(res.meta || null);
        })
        .catch((err) => setError(extractApiError(err, 'Failed to load users.').message))
        .finally(() => setLoading(false));
    },
    [page, q, roleFilter, statusFilter]
  );

  useEffect(() => {
    load(page, q, roleFilter, statusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, roleFilter, statusFilter]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await usersApi.updateRole(userId, newRole);
      dispatch(showToast({ type: 'success', title: 'Role updated' }));
      load();
    } catch (err) {
      dispatch(
        showToast({
          type: 'error',
          title: 'Update failed',
          message: extractApiError(err, { action: 'save' }).message,
        })
      );
    }
  };

  const handleStatusChange = async (userId, newStatus) => {
    try {
      await usersApi.updateStatus(userId, newStatus);
      dispatch(showToast({ type: 'success', title: 'Account status updated' }));
      load();
    } catch (err) {
      dispatch(
        showToast({
          type: 'error',
          title: 'Update failed',
          message: extractApiError(err, { action: 'save' }).message,
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users Management</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isAdmin
            ? 'View and manage user roles and account status across SmartHire.'
            : 'Read-only directory of SmartHire users.'}
        </p>
      </div>

      <Card padding="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load(1, q, roleFilter, statusFilter);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <Input
            placeholder="Search by name or email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            wrapperClassName="flex-1"
          />
          <Select
            placeholder="All roles"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            options={Object.values(ROLES).map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
            wrapperClassName="sm:w-44"
          />
          <Select
            placeholder="All statuses"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={USER_STATUSES.map((s) => ({ value: s, label: formatLabel(s) }))}
            wrapperClassName="sm:w-40"
          />
          <Button type="submit" variant="secondary">Search</Button>
        </form>
      </Card>

      <ErrorBanner message={error} onRetry={() => load()} />

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading users..." />
        </div>
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" />
      ) : (
        <>
          <Card padding="p-0" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">User</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">{u.firstName} {u.lastName}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{u.department || '—'}</td>
                      <td className="px-5 py-3.5">
                        {isAdmin ? (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800"
                          >
                            {Object.values(ROLES).map((r) => (
                              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                            ))}
                          </select>
                        ) : (
                          <Badge variant="indigo">{ROLE_LABELS[u.role] || u.role}</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {isAdmin ? (
                          <select
                            value={u.status}
                            onChange={(e) => handleStatusChange(u.id, e.target.value)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800"
                          >
                            {USER_STATUSES.map((st) => (
                              <option key={st} value={st}>{formatLabel(st)}</option>
                            ))}
                          </select>
                        ) : (
                          <Badge variant={STATUS_BADGE[u.status] || 'slate'}>{formatLabel(u.status)}</Badge>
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
    </div>
  );
}
