import { useEffect, useState, useCallback } from 'react';
import { ShieldAlert } from 'lucide-react';
import { auditApi } from '../../api/auditApi';
import { extractApiError } from '../../api/axiosInstance';
import { formatDateTimeInTz } from '../../utils/dateUtils';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';

const RESOURCE_TYPES = ['user', 'invitation', 'job', 'candidate', 'application', 'interview', 'cv', 'ai'];

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [action, setAction] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(
    (p = page, act = action, resType = resourceType) => {
      setLoading(true);
      setError('');
      const params = { page: p, limit: 25 };
      if (act) params.action = act;
      if (resType) params.resourceType = resType;
      auditApi
        .listLogs(params)
        .then((res) => {
          setLogs(res.data || []);
          setMeta(res.meta || null);
        })
        .catch((err) => setError(extractApiError(err, 'Failed to load audit logs.').message))
        .finally(() => setLoading(false));
    },
    [page, action, resourceType]
  );

  useEffect(() => {
    load(page, action, resourceType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, resourceType]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
        <p className="text-sm text-slate-500 mt-0.5">Read-only security and recruitment event feed.</p>
      </div>

      <Card padding="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load(1, action, resourceType);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <Input
            placeholder="Filter by action (e.g. cv.downloaded, user.role_changed)..."
            value={action}
            onChange={(e) => setAction(e.target.value)}
            wrapperClassName="flex-1"
          />
          <Select
            placeholder="All resource types"
            value={resourceType}
            onChange={(e) => {
              setResourceType(e.target.value);
              setPage(1);
            }}
            options={RESOURCE_TYPES}
            wrapperClassName="sm:w-48"
          />
          <Button type="submit" variant="secondary">Filter</Button>
        </form>
      </Card>

      <ErrorBanner message={error} onRetry={() => load()} />

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading audit logs..." />
        </div>
      ) : logs.length === 0 ? (
        <EmptyState icon={ShieldAlert} title="No audit logs found" />
      ) : (
        <>
          <Card padding="p-0" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50 text-left font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Timestamp (UTC)</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        {formatDateTimeInTz(log.createdAt, 'UTC')}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="indigo">{log.action}</Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <div>{log.actorEmail || 'System'}</div>
                        <div className="text-[11px] text-slate-400">{log.actorRole || ''}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {log.resourceType}
                        {log.resourceId && (
                          <span className="text-slate-400 ml-1">({log.resourceId.slice(-6)})</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{log.ipAddress || '—'}</td>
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
