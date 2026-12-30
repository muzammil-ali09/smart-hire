import { useEffect, useState, useCallback } from 'react';
import { Briefcase } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { selectCurrentUser, selectIsAuthenticated } from '../../features/auth/authSlice';
import { fetchPublicJobs, setJobFilters, resetJobFilters } from '../../features/jobs/jobsSlice';
import JobCard from '../../components/jobs/JobCard';
import JobFilters from '../../components/jobs/JobFilters';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';

export default function JobsBoardPage() {
  const dispatch = useAppDispatch();
  const { publicList, filters, meta, loading, error } = useAppSelector((state) => state.jobs);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const user = useAppSelector(selectCurrentUser);
  const inDashboard = isAuthenticated && user;
  const [page, setPage] = useState(1);

  const loadJobs = useCallback(
    (targetPage = page, activeFilters = filters) => {
      const params = { page: targetPage, limit: 12 };
      Object.entries(activeFilters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      dispatch(fetchPublicJobs(params));
    },
    [dispatch, page, filters]
  );

  useEffect(() => {
    loadJobs(page, filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleFilterChange = (partial) => {
    dispatch(setJobFilters(partial));
  };

  const handleSearch = () => {
    setPage(1);
    loadJobs(1, filters);
  };

  const handleReset = () => {
    const empty = {
      q: '',
      department: '',
      location: '',
      workMode: '',
      employmentType: '',
      experienceLevel: '',
    };
    dispatch(resetJobFilters());
    setPage(1);
    loadJobs(1, empty);
  };

  return (
    <div className={inDashboard ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6'}>
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Open Positions</h1>
        <p className="mt-1 text-slate-600">Discover roles that match your skills and apply directly.</p>
      </div>

      <JobFilters
        filters={filters}
        onChange={handleFilterChange}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      <ErrorBanner message={error} onRetry={() => loadJobs(page, filters)} />

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading open roles..." />
        </div>
      ) : publicList.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matching jobs found"
          description="Try adjusting your search keywords or clearing some filters."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publicList.map((job) => (
              <JobCard key={job.id || job._id} job={job} />
            ))}
          </div>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}
    </div>
  );
}
