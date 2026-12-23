import { Search, RotateCcw } from 'lucide-react';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { WORK_MODES, EMPLOYMENT_TYPES, EXPERIENCE_LEVELS } from '../../utils/constants';

export default function JobFilters({ filters, onChange, onReset, onSearch }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch?.();
      }}
      className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            name="q"
            aria-label="Search jobs"
            placeholder="Search job title, skills, or keywords..."
            value={filters.q || ''}
            onChange={(e) => onChange({ q: e.target.value })}
            className="pl-9"
          />
        </div>
        <div className="md:col-span-3">
          <Input
            name="department"
            aria-label="Department"
            placeholder="Department (e.g. Engineering)"
            value={filters.department || ''}
            onChange={(e) => onChange({ department: e.target.value })}
          />
        </div>
        <div className="md:col-span-2">
          <Input
            name="location"
            aria-label="Location"
            placeholder="Location"
            value={filters.location || ''}
            onChange={(e) => onChange({ location: e.target.value })}
          />
        </div>
        <div className="md:col-span-2 flex gap-2">
          <Button type="submit" className="flex-1">
            Search
          </Button>
          <Button type="button" variant="secondary" onClick={onReset} title="Reset filters" aria-label="Reset filters">
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Select
          name="workMode"
          aria-label="Work mode"
          placeholder="All work modes"
          value={filters.workMode || ''}
          onChange={(e) => onChange({ workMode: e.target.value })}
          options={WORK_MODES}
        />
        <Select
          name="employmentType"
          aria-label="Employment type"
          placeholder="All employment types"
          value={filters.employmentType || ''}
          onChange={(e) => onChange({ employmentType: e.target.value })}
          options={EMPLOYMENT_TYPES}
        />
        <Select
          name="experienceLevel"
          aria-label="Experience level"
          placeholder="All experience levels"
          value={filters.experienceLevel || ''}
          onChange={(e) => onChange({ experienceLevel: e.target.value })}
          options={EXPERIENCE_LEVELS}
        />
      </div>
    </form>
  );
}
