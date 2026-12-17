import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { AdminTeacherResultRecord } from '../../types';
import { SYLLABUS_OPTIONS } from '../../constants/syllabuses';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { TableSkeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import {
  Search,
  ClipboardCheck,
  Eye,
  Star,
  UserCheck,
  RefreshCw,
  AlertCircle,
  Filter,
  CalendarDays,
  Clock,
  BookOpen,
  Phone,
} from 'lucide-react';

export const AdminTeacherResults: React.FC = () => {
  const [results, setResults] = useState<AdminTeacherResultRecord[]>([]);
  const [teachers, setTeachers] = useState<{ _id: string; teacherId: string; name: string }[]>([]);
  const [availableSyllabuses, setAvailableSyllabuses] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [syllabusFilter, setSyllabusFilter] = useState('');

  const [viewingResult, setViewingResult] = useState<AdminTeacherResultRecord | null>(null);

  const fetchTeacherResults = async (
    qSearch = search,
    qTeacher = teacherFilter,
    qDate = dateFilter,
    qSyllabus = syllabusFilter
  ) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (qSearch) params.set('search', qSearch);
      if (qTeacher) params.set('teacherId', qTeacher);
      if (qDate) params.set('date', qDate);
      if (qSyllabus) params.set('syllabus', qSyllabus);

      const res = await api.get(`/admin/teacher-results?${params.toString()}`);
      if (res.success) {
        setResults(res.results || []);
        setTotalCount(res.totalCount || 0);
        if (res.teachers) setTeachers(res.teachers);

        const merged = Array.from(
          new Set([
            ...SYLLABUS_OPTIONS.map((s) => s.title),
            ...(res.availableSyllabuses || []),
          ])
        );
        setAvailableSyllabuses(merged);
      } else {
        setError(res.message || 'Failed to load teacher-submitted results.');
      }
    } catch {
      setError('Server connection error while fetching teacher results.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeacherResults();
  }, []);

  const handleResetFilters = () => {
    setSearch('');
    setTeacherFilter('');
    setDateFilter('');
    setSyllabusFilter('');
    fetchTeacherResults('', '', '', '');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {error && (
        <div className="p-4 rounded-2xl border bg-rose-50 text-rose-800 border-rose-200 flex items-center space-x-2.5 text-xs sm:text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-brand-600 mb-1">
            <ClipboardCheck className="w-4 h-4" />
            <span>Instructor Result Monitoring</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Teacher Results</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Monitor every assessment result submitted by approved teachers with verified evaluator attribution.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-brand-50 border border-brand-200 rounded-2xl px-4 py-2 text-center">
            <span className="text-[10px] font-bold uppercase text-brand-700 block">Total Teacher Results</span>
            <span className="text-lg font-extrabold text-brand-900">{totalCount}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Student Name or ID */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                fetchTeacherResults(e.target.value, teacherFilter, dateFilter, syllabusFilter);
              }}
              placeholder="Search by Student Name or Student ID..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 bg-slate-50/50"
            />
          </div>

          {/* Filter by Teacher */}
          <select
            value={teacherFilter}
            onChange={(e) => {
              setTeacherFilter(e.target.value);
              fetchTeacherResults(search, e.target.value, dateFilter, syllabusFilter);
            }}
            className="px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
          >
            <option value="">All Teachers</option>
            {teachers.map((t) => (
              <option key={t._id} value={t.teacherId}>
                {t.name} ({t.teacherId})
              </option>
            ))}
          </select>

          {/* Filter by Date */}
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              fetchTeacherResults(search, teacherFilter, e.target.value, syllabusFilter);
            }}
            title="Filter by Date"
            className="px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
          />

          {/* Filter by Syllabus + Refresh */}
          <div className="flex items-center space-x-2">
            <select
              value={syllabusFilter}
              onChange={(e) => {
                setSyllabusFilter(e.target.value);
                fetchTeacherResults(search, teacherFilter, dateFilter, e.target.value);
              }}
              className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
            >
              <option value="">All Syllabuses</option>
              {availableSyllabuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              onClick={() => fetchTeacherResults(search, teacherFilter, dateFilter, syllabusFilter)}
              className="p-2.5 text-slate-500 hover:text-brand-600 bg-slate-50 rounded-xl border border-slate-200"
              title="Refresh Results"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {(search || teacherFilter || dateFilter || syllabusFilter) && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 flex items-center space-x-1">
              <Filter className="w-3.5 h-3.5 text-brand-600" />
              <span>
                Showing <strong>{results.length}</strong> matching result(s)
              </span>
            </span>
            <button
              onClick={handleResetFilters}
              className="font-semibold text-brand-600 hover:underline"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Results Display */}
      {loading ? (
        <TableSkeleton rows={6} cols={10} />
      ) : results.length === 0 ? (
        <EmptyState
          title="No Teacher Results Found"
          description="No teacher-submitted test results match your current filter selection."
          actionText={search || teacherFilter || dateFilter || syllabusFilter ? 'Reset Filters' : undefined}
          onAction={search || teacherFilter || dateFilter || syllabusFilter ? handleResetFilters : undefined}
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:hidden">
            {results.map((r) => (
              <div
                key={r.resultId}
                onClick={() => setViewingResult(r)}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 cursor-pointer hover:border-brand-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{r.studentName}</h3>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                        {r.studentId}
                      </span>
                      <span className="text-[11px] text-slate-500">{r.phone || 'N/A'}</span>
                    </div>
                  </div>
                  <Eye className="w-4 h-4 text-slate-400" />
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1.5">
                  <p className="font-bold text-indigo-950">{r.syllabus}</p>
                  <p className="text-slate-600">
                    {r.testDate} &bull; {r.testSlot}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-500 block">MEMORY</span>
                    <Badge status={r.memoryGrade} className="mt-1" />
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-500 block">MISTAKES</span>
                    <Badge status={r.mistakesGrade} className="mt-1" />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-400">
                    {new Date(r.resultDate).toLocaleDateString()}
                  </span>
                  <span className="inline-flex items-center space-x-1 font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{r.teacherName}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table — Teacher Name strictly in FINAL column */}
          <div className="hidden sm:block bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-4">Student Name</th>
                    <th className="px-4 py-4">Student ID</th>
                    <th className="px-4 py-4">Syllabus</th>
                    <th className="px-4 py-4">Phone Number</th>
                    <th className="px-4 py-4">Test Date</th>
                    <th className="px-4 py-4">Test Slot</th>
                    <th className="px-4 py-4">
                      <span className="inline-flex items-center space-x-1">
                        <span>Memory</span>
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      </span>
                    </th>
                    <th className="px-4 py-4">
                      <span className="inline-flex items-center space-x-1">
                        <span>Mistakes</span>
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      </span>
                    </th>
                    <th className="px-4 py-4">Result Date</th>
                    <th className="px-4 py-4">Teacher Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr
                      key={r.resultId}
                      onClick={() => setViewingResult(r)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      title="Click to view full result details"
                    >
                      <td className="px-4 py-3.5 font-bold text-slate-900">{r.studentName}</td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold text-brand-700 bg-brand-50 border border-brand-200/70 px-2 py-0.5 rounded">
                          {r.studentId}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-indigo-950 bg-indigo-50 border border-indigo-200/70 px-2 py-0.5 rounded-md">
                          {r.syllabus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-600">{r.phone || 'N/A'}</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800 whitespace-nowrap">{r.testDate}</td>
                      <td className="px-4 py-3.5 font-semibold text-brand-700 whitespace-nowrap">{r.testSlot}</td>
                      <td className="px-4 py-3.5">
                        <Badge status={r.memoryGrade} />
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge status={r.mistakesGrade} />
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                        {new Date(r.resultDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center space-x-1.5 font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg whitespace-nowrap">
                          <UserCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>{r.teacherName}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Individual Result Details Modal */}
      <Modal
        isOpen={!!viewingResult}
        onClose={() => setViewingResult(null)}
        title="Teacher Result Details"
        subtitle="Full examination evaluation and verified teacher attribution"
        maxWidth="md"
      >
        {viewingResult && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900">{viewingResult.studentName}</h3>
                <span className="font-mono font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2.5 py-0.5 rounded">
                  {viewingResult.studentId}
                </span>
              </div>
              <p className="text-slate-600 flex items-center space-x-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                <span>{viewingResult.phone || 'N/A'}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 flex items-center space-x-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Syllabus</span>
                </span>
                <p className="font-bold text-indigo-900 mt-0.5">{viewingResult.syllabus}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 flex items-center space-x-1">
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Test Date</span>
                </span>
                <p className="font-bold text-slate-900 mt-0.5">{viewingResult.testDate}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Test Slot</span>
                </span>
                <p className="font-bold text-brand-700 mt-0.5">{viewingResult.testSlot}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 block">Result Date</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {new Date(viewingResult.resultDate).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-2xl">
                <span className="text-[11px] font-bold text-slate-600 block mb-1.5">MEMORY GRADE</span>
                <Badge status={viewingResult.memoryGrade} className="text-sm px-4 py-1" />
              </div>
              <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-2xl">
                <span className="text-[11px] font-bold text-slate-600 block mb-1.5">MISTAKES GRADE</span>
                <Badge status={viewingResult.mistakesGrade} className="text-sm px-4 py-1" />
              </div>
            </div>

            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl flex items-center justify-between">
              <span className="text-indigo-900 font-semibold">Posted By Teacher</span>
              <span className="font-extrabold text-indigo-950">
                {viewingResult.teacherName} ({viewingResult.teacherId})
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
