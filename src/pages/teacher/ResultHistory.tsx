import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { TeacherResultRecord, TeacherBookingRecord } from '../../types';
import { SYLLABUS_OPTIONS } from '../../constants/syllabuses';
import { Badge } from '../../components/Badge';
import { TableSkeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import { TeacherPostResultModal } from '../../components/TeacherPostResultModal';
import {
  Search,
  History,
  Edit2,
  Star,
  BookOpen,
  CalendarDays,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

export const TeacherResultHistory: React.FC = () => {
  const [results, setResults] = useState<TeacherResultRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [syllabusFilter, setSyllabusFilter] = useState('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [editingResult, setEditingResult] = useState<TeacherResultRecord | null>(null);

  const fetchHistory = async (qSearch = search, qDate = dateFilter, qSyllabus = syllabusFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (qSearch) params.set('search', qSearch);
      if (qDate) params.set('date', qDate);
      if (qSyllabus) params.set('syllabus', qSyllabus);

      const res = await api.get(`/teacher/results?${params.toString()}`);
      if (res.success) {
        setResults(res.results || []);
      } else {
        setNotification({ type: 'error', message: res.message || 'Failed to load result history.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Server connection error.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const toBookingAdapter = (r: TeacherResultRecord): TeacherBookingRecord => ({
    bookingId: r.bookingId || r.resultId,
    studentDbId: '',
    studentId: r.studentId,
    studentName: r.studentName,
    studentPhone: r.studentPhone,
    syllabus: r.syllabus,
    testDate: r.testDate,
    testSlot: r.testSlot,
    slotTitle: 'Assessment Session',
    bookingStatus: 'completed',
    bookedAt: r.dateUploaded,
    resultId: r.resultId,
    resultStatus: 'Published',
    memoryGrade: r.memoryGrade,
    mistakesGrade: r.mistakesGrade,
    teacherId: r.teacherId,
    teacherName: r.teacherName,
    dateUploaded: r.dateUploaded,
  });

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in max-w-7xl mx-auto">
      {notification && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between text-xs sm:text-sm font-medium shadow-sm ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="font-bold px-2 py-1">
            &times;
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-brand-600 mb-1">
            <History className="w-4 h-4" />
            <span>Submitted Evaluations Log</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Result History</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Review every student test result you have published. You can update Memory or Mistakes grades for bookings you evaluated.
          </p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-2.5 text-center shrink-0">
          <span className="text-[10px] font-bold uppercase text-emerald-700 block">Results Posted</span>
          <span className="text-lg font-extrabold text-emerald-900">{results.length}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              fetchHistory(e.target.value, dateFilter, syllabusFilter);
            }}
            placeholder="Search by Student Name or Student ID..."
            className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 bg-slate-50/60"
          />
        </div>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            fetchHistory(search, e.target.value, syllabusFilter);
          }}
          className="px-3.5 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 bg-white font-medium text-slate-700"
        />

        <div className="flex items-center space-x-2">
          <select
            value={syllabusFilter}
            onChange={(e) => {
              setSyllabusFilter(e.target.value);
              fetchHistory(search, dateFilter, e.target.value);
            }}
            className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 bg-white font-medium text-slate-700"
          >
            <option value="">All Syllabuses</option>
            {SYLLABUS_OPTIONS.map((s) => (
              <option key={s.id} value={s.title}>
                {s.title}
              </option>
            ))}
          </select>
          <button
            onClick={() => fetchHistory(search, dateFilter, syllabusFilter)}
            className="p-2.5 text-slate-500 hover:text-brand-600 bg-slate-50 rounded-2xl border border-slate-200"
            title="Refresh History"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* History List */}
      {loading ? (
        <TableSkeleton rows={5} cols={7} />
      ) : results.length === 0 ? (
        <EmptyState
          title="No Results Submitted Yet"
          description="Results you publish from All Student Bookings or Post Results will be recorded permanently here."
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:hidden">
            {results.map((r) => (
              <div key={r.resultId} className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3.5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{r.studentName}</h3>
                    <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded mt-1 inline-block">
                      {r.studentId}
                    </span>
                  </div>
                  <Badge status="Published" />
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1.5">
                  <div className="font-bold text-indigo-950 flex items-center space-x-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{r.syllabus}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="inline-flex items-center space-x-1">
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>{r.testDate}</span>
                    </span>
                    <span className="inline-flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{r.testSlot}</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-500 block">MEMORY</span>
                    <Badge status={r.memoryGrade} className="mt-1" />
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-500 block">MISTAKES</span>
                    <Badge status={r.mistakesGrade} className="mt-1" />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">
                    Submitted: {new Date(r.dateUploaded).toLocaleString()}
                  </span>
                  <button
                    onClick={() => setEditingResult(r)}
                    className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-xl"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Update</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden sm:block bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50/90 text-slate-500 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-4">Student Name & ID</th>
                    <th className="px-5 py-4">Syllabus</th>
                    <th className="px-5 py-4">Test Date & Slot</th>
                    <th className="px-5 py-4">
                      <span className="inline-flex items-center space-x-1">
                        <span>Memory</span>
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      </span>
                    </th>
                    <th className="px-5 py-4">
                      <span className="inline-flex items-center space-x-1">
                        <span>Mistakes</span>
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      </span>
                    </th>
                    <th className="px-5 py-4">Submitted Date & Time</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr key={r.resultId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{r.studentName}</p>
                        <span className="font-mono text-xs font-semibold text-brand-700 bg-brand-50 px-1.5 py-0.5 rounded">
                          {r.studentId}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-semibold text-indigo-950 bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 rounded-lg text-xs">
                          {r.syllabus}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-semibold text-slate-800">{r.testDate}</p>
                        <p className="text-slate-500">{r.testSlot}</p>
                      </td>
                      <td className="px-5 py-4">
                        <Badge status={r.memoryGrade} />
                      </td>
                      <td className="px-5 py-4">
                        <Badge status={r.mistakesGrade} />
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">
                        {new Date(r.dateUploaded).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setEditingResult(r)}
                          className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-xl transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Update</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <TeacherPostResultModal
        isOpen={!!editingResult}
        onClose={() => setEditingResult(null)}
        booking={editingResult ? toBookingAdapter(editingResult) : null}
        editResultId={editingResult?.resultId || null}
        initialMemoryGrade={editingResult?.memoryGrade || ''}
        initialMistakesGrade={editingResult?.mistakesGrade || ''}
        onSuccess={(msg) => {
          setNotification({ type: 'success', message: msg });
          fetchHistory(search, dateFilter, syllabusFilter);
        }}
      />
    </div>
  );
};
