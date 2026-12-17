import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../api/client';
import { TeacherBookingRecord } from '../../types';
import { SYLLABUS_OPTIONS } from '../../constants/syllabuses';
import { formatDayOfWeek } from '../../utils/formatters';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { TableSkeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import { TeacherPostResultModal } from '../../components/TeacherPostResultModal';
import { WhatsAppPhoneLink } from '../../components/WhatsAppPhoneLink';
import {
  Search,
  Award,
  Eye,
  BookOpen,
  CalendarDays,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Filter,
  User,
  LayoutGrid,
  List,
} from 'lucide-react';

interface DateDayTimeGroup {
  key: string;
  testDate: string;
  testDay: string;
  testSlot: string;
  rawStartTime: string;
  slotTitle: string;
  slotLocation: string;
  bookings: TeacherBookingRecord[];
}

export const TeacherBookings: React.FC = () => {
  const [bookings, setBookings] = useState<TeacherBookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'grouped' | 'table'>('grouped');

  const [totalCount, setTotalCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [publishedCount, setPublishedCount] = useState(0);
  const [availableSyllabuses, setAvailableSyllabuses] = useState<string[]>([]);

  // Filters
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [syllabusFilter, setSyllabusFilter] = useState('');
  const [resultStatusFilter, setResultStatusFilter] = useState('');

  // Notifications & Modals
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [viewingBooking, setViewingBooking] = useState<TeacherBookingRecord | null>(null);
  const [postingBooking, setPostingBooking] = useState<TeacherBookingRecord | null>(null);

  const fetchBookings = async (
    qSearch = search,
    qDate = dateFilter,
    qSyllabus = syllabusFilter,
    qStatus = resultStatusFilter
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
        setTotalCount(res.totalCount || 0);
        setPendingCount(res.pendingCount || 0);
        setPublishedCount(res.publishedCount || 0);

        const mergedSyllabuses = Array.from(
          new Set([
            ...SYLLABUS_OPTIONS.map((s) => s.title),
            ...(res.availableSyllabuses || []),
          ])
        );
        setAvailableSyllabuses(mergedSyllabuses);
      } else {
        setNotification({ type: 'error', message: res.message || 'Failed to load student bookings.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Server connection error while fetching student bookings.' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleResetFilters = () => {
    setSearch('');
    setDateFilter('');
    setSyllabusFilter('');
    setResultStatusFilter('');
    fetchBookings('', '', '', '');
  };

  // Gather all bookings strictly by Date - Day - Time
  const groupedBookings: DateDayTimeGroup[] = useMemo(() => {
    const groupsMap = new Map<string, DateDayTimeGroup>();

    for (const b of bookings) {
      const testDate = b.testDate || 'N/A';
      const testDay = b.testDay || formatDayOfWeek(testDate);
      const testSlot = b.testSlot || 'N/A';
      const key = `${testDate}__${testDay}__${testSlot}`;

      if (!groupsMap.has(key)) {
        groupsMap.set(key, {
          key,
          testDate,
          testDay,
          testSlot,
          rawStartTime: b.rawStartTime || '',
          slotTitle: b.slotTitle || 'Assessment Session',
          slotLocation: b.slotLocation || 'Main Examination Hall',
          bookings: [],
        });
      }
      groupsMap.get(key)!.bookings.push(b);
    }

    // Sort groups by Date (newest/upcoming first) then Time (earliest first)
    return Array.from(groupsMap.values()).sort((a, b) => {
      const dateCmp = b.testDate.localeCompare(a.testDate);
      if (dateCmp !== 0) return dateCmp;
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

      {/* Header & Summary */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-brand-600 mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Complete Student Booking Directory</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">All Student Bookings</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Bookings across all past, current, and future dates gathered neatly by{' '}
            <strong className="text-slate-800">Date &ndash; Day &ndash; Time</strong> with full student &amp; slot details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl px-3.5 py-2 text-center min-w-[76px]">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Total</span>
            <span className="text-base sm:text-lg font-extrabold text-slate-900">{totalCount}</span>
          </div>
          <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl px-3.5 py-2 text-center min-w-[76px]">
            <span className="text-[10px] font-bold uppercase text-amber-700 block">Pending</span>
            <span className="text-base sm:text-lg font-extrabold text-amber-800">{pendingCount}</span>
          </div>
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl px-3.5 py-2 text-center min-w-[76px]">
            <span className="text-[10px] font-bold uppercase text-emerald-700 block">Published</span>
            <span className="text-base sm:text-lg font-extrabold text-emerald-800">{publishedCount}</span>
          </div>

          <div className="inline-flex rounded-2xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('grouped')}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                viewMode === 'grouped' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Date - Day - Time</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                viewMode === 'table' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Table View</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search by Student Name or Student ID */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                fetchBookings(e.target.value, dateFilter, syllabusFilter, resultStatusFilter);
              }}
              placeholder="Search by Student Name or Student ID..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 bg-slate-50/60"
            />
          </div>

          {/* Filter by Test Date */}
          <div>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                fetchBookings(search, e.target.value, syllabusFilter, resultStatusFilter);
              }}
              title="Filter by Test Date"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 bg-white font-medium text-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          {/* Filter by Syllabus */}
          <div>
            <select
              value={syllabusFilter}
              onChange={(e) => {
                setSyllabusFilter(e.target.value);
                fetchBookings(search, dateFilter, e.target.value, resultStatusFilter);
              }}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 bg-white font-medium text-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="">All Syllabuses</option>
              {availableSyllabuses.map((syl) => (
                <option key={syl} value={syl}>
                  {syl}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Result Status */}
          <div className="flex items-center space-x-2">
            <select
              value={resultStatusFilter}
              onChange={(e) => {
                setResultStatusFilter(e.target.value);
                fetchBookings(search, dateFilter, syllabusFilter, e.target.value);
              }}
              className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 bg-white font-medium text-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="">All Result Statuses</option>
              <option value="Pending">Pending Only</option>
              <option value="Published">Published Only</option>
            </select>

            <button
              onClick={() => {
                setRefreshing(true);
                fetchBookings(search, dateFilter, syllabusFilter, resultStatusFilter);
              }}
              disabled={refreshing}
              className="p-2.5 text-slate-500 hover:text-brand-600 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-200"
              title="Refresh Bookings"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {(search || dateFilter || syllabusFilter || resultStatusFilter) && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 flex items-center space-x-1">
              <Filter className="w-3.5 h-3.5 text-brand-600" />
              <span>
                Showing <strong>{bookings.length}</strong> matching booking(s) across{' '}
                <strong>{groupedBookings.length}</strong> session(s)
              </span>
            </span>
            <button
              onClick={handleResetFilters}
              className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Bookings Content */}
      {loading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No Student Bookings Found"
          description="No student bookings match your current search or filter selection."
          actionText={search || dateFilter || syllabusFilter || resultStatusFilter ? 'Reset Filters' : undefined}
          onAction={search || dateFilter || syllabusFilter || resultStatusFilter ? handleResetFilters : undefined}
        />
      ) : viewMode === 'grouped' ? (
        /* GATHERED VIEW BY DATE - DAY - TIME */
        <div className="space-y-6">
          {groupedBookings.map((group) => {
            const groupPending = group.bookings.filter((b) => b.resultStatus === 'Pending').length;
            const groupPublished = group.bookings.length - groupPending;

            return (
              <div
                key={group.key}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden"
              >
                {/* Date - Day - Time Group Header */}
                <div className="bg-gradient-to-r from-[#0F172A] via-slate-900 to-brand-950 text-white px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start sm:items-center space-x-3">
                    <div className="p-2.5 rounded-2xl bg-brand-600 text-white shadow-sm shrink-0">
                      <CalendarDays className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                          {group.testDate} &ndash; {group.testDay} &ndash; {group.testSlot}
                        </h2>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/20 text-white">
                      {group.bookings.length} {group.bookings.length === 1 ? 'Student' : 'Students'}
                    </span>
                    {groupPending > 0 && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 border border-amber-400/40 text-amber-200">
                        {groupPending} Pending
                      </span>
                    )}
                    {groupPublished > 0 && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                        {groupPublished} Published
                      </span>
                    )}
                  </div>
                </div>

                {/* All Student Bookings belonging to this Date - Day - Time */}
                <div className="divide-y divide-slate-100">
                  {group.bookings.map((b) => (
                    <div
                      key={b.bookingId}
                      className="p-4 sm:px-6 sm:py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm sm:text-base">{b.studentName}</span>
                          <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded-md">
                            {b.studentId}
                          </span>
                          <WhatsAppPhoneLink phone={b.studentPhone} studentName={b.studentName} compact />
                          <Badge status={b.resultStatus} />
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
                          <span className="inline-flex items-center space-x-1.5 font-bold text-indigo-950 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                            <BookOpen className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span>Syllabus: {b.syllabus}</span>
                          </span>
                          <span className="inline-flex items-center space-x-1 font-medium text-slate-700">
                            <CalendarDays className="w-3.5 h-3.5 text-brand-600" />
                            <span>
                              {b.testDate} ({b.testDay || formatDayOfWeek(b.testDate)})
                            </span>
                          </span>
                          <span className="inline-flex items-center space-x-1 font-semibold text-brand-700 bg-brand-50/70 border border-brand-200/70 px-2 py-0.5 rounded-md">
                            <Clock className="w-3.5 h-3.5 text-brand-600" />
                            <span>{b.testSlot}</span>
                          </span>
                          {b.resultStatus === 'Published' && (
                            <span className="inline-flex items-center space-x-1 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>
                                Memory: {b.memoryGrade} | Mistakes: {b.mistakesGrade}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0 self-end lg:self-auto">
                        <button
                          onClick={() => setViewingBooking(b)}
                          className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>

                        {b.resultStatus === 'Pending' ? (
                          <button
                            onClick={() => setPostingBooking(b)}
                            className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs transition-all active:scale-98"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>Post Result</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Submitted</span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50/90 text-slate-500 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-5 py-4">Student Name</th>
                  <th className="px-5 py-4">Student ID</th>
                  <th className="px-5 py-4">Syllabus</th>
                  <th className="px-5 py-4">Phone Number</th>
                  <th className="px-5 py-4">Date &ndash; Day &ndash; Time</th>
                  <th className="px-5 py-4">Result Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.bookingId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-4 font-bold text-slate-900">{b.studentName}</td>
                    <td className="px-5 py-4">
                      <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 border border-brand-200/70 px-2 py-0.5 rounded-md">
                        {b.studentId}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center font-semibold text-indigo-950 bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 rounded-lg text-xs">
                        {b.syllabus}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <WhatsAppPhoneLink phone={b.studentPhone} studentName={b.studentName} compact />
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p className="font-bold text-slate-900">
                        {b.testDate} &ndash; {b.testDay || formatDayOfWeek(b.testDate)}
                      </p>
                      <p className="font-semibold text-brand-700">{b.testSlot}</p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge status={b.resultStatus} />
                    </td>
                    <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => setViewingBooking(b)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      {b.resultStatus === 'Pending' ? (
                        <button
                          onClick={() => setPostingBooking(b)}
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs transition-colors"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>Post Result</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl">
                          Mem: {b.memoryGrade} | Mist: {b.mistakesGrade}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Complete Student Booking Details Modal */}
      <Modal
        isOpen={!!viewingBooking}
        onClose={() => setViewingBooking(null)}
        title="Student Booking Details"
        subtitle="Complete examination registration & evaluation overview"
        maxWidth="md"
        footer={
          viewingBooking && (
            <div className="flex items-center justify-end space-x-2.5 w-full">
              <button
                type="button"
                onClick={() => setViewingBooking(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
              >
                Close
              </button>
              {viewingBooking.resultStatus === 'Pending' && (
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingBooking;
                    setViewingBooking(null);
                    setPostingBooking(target);
                  }}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Post Result Now</span>
                </button>
              )}
            </div>
          )
        }
      >
        {viewingBooking && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm flex items-center space-x-1.5">
                  <User className="w-4 h-4 text-brand-600" />
                  <span>{viewingBooking.studentName}</span>
                </span>
                <span className="font-mono font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded">
                  {viewingBooking.studentId}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <WhatsAppPhoneLink phone={viewingBooking.studentPhone} studentName={viewingBooking.studentName} compact />
                <Badge status={viewingBooking.resultStatus} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 block">Syllabus</span>
                <span className="font-bold text-indigo-900 text-sm">{viewingBooking.syllabus}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 block">Test Date &amp; Day</span>
                <span className="font-bold text-slate-900 text-sm">
                  {viewingBooking.testDate} ({viewingBooking.testDay || formatDayOfWeek(viewingBooking.testDate)})
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 col-span-2">
                <span className="text-slate-400 block">Test Slot</span>
                <span className="font-bold text-brand-700">{viewingBooking.testSlot}</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
              <span className="text-slate-500">Booking Registered On</span>
              <span className="font-semibold text-slate-800">
                {new Date(viewingBooking.bookedAt).toLocaleString()}
              </span>
            </div>

            {viewingBooking.resultStatus === 'Published' && (
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                <span className="font-bold text-emerald-900 block">Published Evaluation</span>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-white p-2.5 rounded-xl border border-emerald-200">
                    <span className="text-[10px] font-bold text-slate-500 block">MEMORY</span>
                    <Badge status={viewingBooking.memoryGrade || '—'} className="mt-1" />
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-emerald-200">
                    <span className="text-[10px] font-bold text-slate-500 block">MISTAKES</span>
                    <Badge status={viewingBooking.mistakesGrade || '—'} className="mt-1" />
                  </div>
                </div>
                {viewingBooking.teacherName && (
                  <p className="text-[11px] text-emerald-800 pt-1">
                    Evaluated by: <strong>{viewingBooking.teacherName}</strong>{' '}
                    {viewingBooking.teacherId ? `(${viewingBooking.teacherId})` : ''}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Post Result Modal */}
      <TeacherPostResultModal
        isOpen={!!postingBooking}
        onClose={() => setPostingBooking(null)}
        booking={postingBooking}
        onSuccess={(msg) => {
          setNotification({ type: 'success', message: msg });
          fetchBookings(search, dateFilter, syllabusFilter, resultStatusFilter);
        }}
      />
    </div>
  );
};
