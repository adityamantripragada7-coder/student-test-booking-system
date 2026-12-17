import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../api/client';
import { TeacherBookingRecord } from '../../types';
import { SYLLABUS_OPTIONS } from '../../constants/syllabuses';
import { formatDayOfWeek } from '../../utils/formatters';
import { Badge } from '../../components/Badge';
import { TableSkeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import { TeacherPostResultModal } from '../../components/TeacherPostResultModal';
import { WhatsAppPhoneLink } from '../../components/WhatsAppPhoneLink';
import {
  Search,
  Award,
  BookOpen,
  CalendarDays,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  RefreshCw,
} from 'lucide-react';

export const TeacherPostResults: React.FC = () => {
  const [bookings, setBookings] = useState<TeacherBookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [syllabusFilter, setSyllabusFilter] = useState('');
  const [showFilter, setShowFilter] = useState<'Pending' | ''>('Pending');

  const [postingBooking, setPostingBooking] = useState<TeacherBookingRecord | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchBookings = async (
    qSearch = search,
    qDate = dateFilter,
    qSyllabus = syllabusFilter,
    qStatus = showFilter
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (qSearch) params.set('search', qSearch);
      if (qDate) params.set('date', qDate);
      if (qSyllabus) params.set('syllabus', qSyllabus);
      if (qStatus) params.set('resultStatus', qStatus);

      const res = await api.get(`/teacher/bookings?${params.toString()}`);
      if (res.success) {
        setBookings(res.bookings || []);
      } else {
        setNotification({ type: 'error', message: res.message || 'Failed to load student bookings.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Server connection error.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const groupedByDateDayTime = useMemo(() => {
    const map = new Map<
      string,
      { key: string; testDate: string; testDay: string; testSlot: string; rawStartTime: string; items: TeacherBookingRecord[] }
    >();
    for (const b of bookings) {
      const testDate = b.testDate || 'N/A';
      const testDay = b.testDay || formatDayOfWeek(testDate);
      const testSlot = b.testSlot || 'N/A';
      const key = `${testDate}__${testDay}__${testSlot}`;
      if (!map.has(key)) {
        map.set(key, { key, testDate, testDay, testSlot, rawStartTime: b.rawStartTime || '', items: [] });
      }
      map.get(key)!.items.push(b);
    }
    return Array.from(map.values()).sort((a, b) => {
      const d = b.testDate.localeCompare(a.testDate);
      if (d !== 0) return d;
      return (a.rawStartTime || a.testSlot).localeCompare(b.rawStartTime || b.testSlot);
    });
  }, [bookings]);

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
            <Send className="w-4 h-4" />
            <span>Assessment Evaluation Workspace</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Post Student Results</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Student bookings gathered by <strong className="text-slate-800">Date &ndash; Day &ndash; Time</strong>. Click <strong>Post Result</strong> to evaluate both Memory and Mistakes sections.
          </p>
        </div>

        <div className="inline-flex rounded-2xl bg-slate-100 p-1 border border-slate-200 shrink-0 self-start sm:self-auto">
          <button
            onClick={() => {
              setShowFilter('Pending');
              fetchBookings(search, dateFilter, syllabusFilter, 'Pending');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              showFilter === 'Pending' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pending Only
          </button>
          <button
            onClick={() => {
              setShowFilter('');
              fetchBookings(search, dateFilter, syllabusFilter, '');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              showFilter === '' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Bookings
          </button>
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
              fetchBookings(e.target.value, dateFilter, syllabusFilter, showFilter);
            }}
            placeholder="Search student name or Student ID..."
            className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 bg-slate-50/60"
          />
        </div>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            fetchBookings(search, e.target.value, syllabusFilter, showFilter);
          }}
          className="px-3.5 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 bg-white font-medium text-slate-700"
        />

        <div className="flex items-center space-x-2">
          <select
            value={syllabusFilter}
            onChange={(e) => {
              setSyllabusFilter(e.target.value);
              fetchBookings(search, dateFilter, e.target.value, showFilter);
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
            onClick={() => fetchBookings(search, dateFilter, syllabusFilter, showFilter)}
            className="p-2.5 text-slate-500 hover:text-brand-600 bg-slate-50 rounded-2xl border border-slate-200"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Gathered Sessions */}
      {loading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title={showFilter === 'Pending' ? 'All Bookings Evaluated!' : 'No Student Bookings Found'}
          description={
            showFilter === 'Pending'
              ? 'There are no pending student bookings awaiting result submission right now.'
              : 'No bookings matched your current search criteria.'
          }
        />
      ) : (
        <div className="space-y-6">
          {groupedByDateDayTime.map((grp) => (
            <div
              key={grp.key}
              className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden"
            >
              <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2.5">
                  <CalendarDays className="w-4 h-4 text-brand-400" />
                  <span className="text-sm font-extrabold">
                    {grp.testDate} &ndash; {grp.testDay} &ndash; {grp.testSlot}
                  </span>
                </div>
                <span className="text-xs font-bold bg-white/10 px-3 py-1 rounded-full">
                  {grp.items.length} {grp.items.length === 1 ? 'Student' : 'Students'}
                </span>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {grp.items.map((b) => (
                  <div
                    key={b.bookingId}
                    className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 flex flex-col justify-between space-y-3.5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm sm:text-base">{b.studentName}</h3>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="font-mono text-xs font-bold text-brand-700 bg-white px-2 py-0.5 rounded-md border border-brand-200">
                              {b.studentId}
                            </span>
                            <WhatsAppPhoneLink phone={b.studentPhone} studentName={b.studentName} compact />
                          </div>
                        </div>
                        <Badge status={b.resultStatus} />
                      </div>

                      <div className="p-3 bg-white rounded-xl border border-slate-200/70 space-y-1.5 text-xs">
                        <div className="flex items-center space-x-1.5 font-bold text-indigo-950">
                          <BookOpen className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>Syllabus: {b.syllabus}</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-600 font-medium pt-1 border-t border-slate-100">
                          <span>
                            {b.testDate} ({b.testDay || formatDayOfWeek(b.testDate)})
                          </span>
                          <span className="inline-flex items-center space-x-1 font-semibold text-brand-700">
                            <Clock className="w-3 h-3 text-brand-600" />
                            <span>{b.testSlot}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {b.resultStatus === 'Pending' ? (
                      <button
                        onClick={() => setPostingBooking(b)}
                        className="w-full inline-flex items-center justify-center space-x-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs transition-all active:scale-98"
                      >
                        <Award className="w-4 h-4" />
                        <span>Post Result</span>
                      </button>
                    ) : (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs font-semibold text-emerald-800">
                        <span>Published</span>
                        <span>
                          Memory: <strong>{b.memoryGrade}</strong> | Mistakes: <strong>{b.mistakesGrade}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <TeacherPostResultModal
        isOpen={!!postingBooking}
        onClose={() => setPostingBooking(null)}
        booking={postingBooking}
        onSuccess={(msg) => {
          setNotification({ type: 'success', message: msg });
          fetchBookings(search, dateFilter, syllabusFilter, showFilter);
        }}
      />
    </div>
  );
};
