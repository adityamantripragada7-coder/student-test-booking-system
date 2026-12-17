import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { TeacherBookingRecord } from '../../types';
import { Badge } from '../../components/Badge';
import { CardSkeleton, TableSkeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import { TeacherPostResultModal } from '../../components/TeacherPostResultModal';
import { WhatsAppPhoneLink } from '../../components/WhatsAppPhoneLink';
import {
  BookmarkCheck,
  Award,
  Clock,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  CalendarDays,
  ArrowRight,
  Send,
  History,
} from 'lucide-react';

export const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalResultsPosted: 0,
    totalPublishedResults: 0,
    pendingResults: 0,
  });
  const [recentBookings, setRecentBookings] = useState<TeacherBookingRecord[]>([]);
  const [error, setError] = useState('');
  const [notification, setNotification] = useState<string | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<TeacherBookingRecord | null>(null);
  const [showPostModal, setShowPostModal] = useState(false);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/teacher/dashboard');
      if (res.success) {
        setStats(res.stats);
        setRecentBookings(res.recentBookings || []);
      } else {
        setError(res.message || 'Failed to load teacher dashboard.');
      }
    } catch {
      setError('Server connection error while loading dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <TableSkeleton rows={5} cols={6} />
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in max-w-7xl mx-auto">
      {notification && (
        <div className="p-4 rounded-2xl border bg-emerald-50 text-emerald-800 border-emerald-200 flex items-center justify-between text-xs sm:text-sm font-medium shadow-sm">
          <div className="flex items-center space-x-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification(null)} className="font-bold px-2 py-1 text-emerald-700">
            &times;
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl border bg-rose-50 text-rose-800 border-rose-200 flex items-center space-x-2.5 text-xs sm:text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600">
            <span>Teacher Evaluation Portal</span>
            <span className="text-slate-300">&bull;</span>
            <span className="font-mono bg-brand-50 text-brand-700 border border-brand-200 px-2 py-0.5 rounded-md">
              ID: {user?.teacherId}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, {user?.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Monitor all student slot bookings across past, current, and future sessions and publish official Memory and Mistakes grades.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/teacher/bookings"
            className="inline-flex items-center space-x-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 rounded-2xl transition-colors"
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>All Bookings</span>
          </Link>
          <Link
            to="/teacher/post-results"
            className="inline-flex items-center space-x-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-2xl shadow-sm transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Post Results</span>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/teacher/bookings"
          className="group bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-brand-200 transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Student Bookings
            </span>
            <div className="p-2.5 rounded-xl bg-blue-500 text-white shadow-xs">
              <BookmarkCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{stats.totalBookings}</span>
            <span className="text-xs text-brand-600 font-semibold inline-flex items-center group-hover:translate-x-0.5 transition-transform">
              View All <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </span>
          </div>
        </Link>

        <Link
          to="/teacher/history"
          className="group bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-emerald-200 transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Results Posted
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-xs">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700">
              {stats.totalResultsPosted}
            </span>
            <span className="text-xs text-emerald-700 font-semibold inline-flex items-center group-hover:translate-x-0.5 transition-transform">
              History <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </span>
          </div>
        </Link>

        <Link
          to="/teacher/post-results"
          className="group bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-amber-200 transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Pending Results
            </span>
            <div className="p-2.5 rounded-xl bg-amber-500 text-white shadow-xs">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-700">{stats.pendingResults}</span>
            <span className="text-xs text-amber-700 font-semibold inline-flex items-center group-hover:translate-x-0.5 transition-transform">
              Evaluate <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </span>
          </div>
        </Link>

        <Link
          to="/teacher/history"
          className="group bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-teal-200 transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              All Published Bookings
            </span>
            <div className="p-2.5 rounded-xl bg-teal-600 text-white shadow-xs">
              <History className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-teal-700">
              {stats.totalPublishedResults}
            </span>
            <span className="text-xs text-teal-700 font-semibold">Completed</span>
          </div>
        </Link>
      </div>

      {/* Recent Student Bookings Section */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Recent Student Bookings</h2>
            <p className="text-xs text-slate-500">
              Latest examination registrations across all available dates and slots.
            </p>
          </div>
          <Link
            to="/teacher/bookings"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 hover:underline inline-flex items-center space-x-1"
          >
            <span>View All Student Bookings</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <EmptyState
            title="No Student Bookings Yet"
            description="Student test slot bookings will automatically appear here as students register and book slots."
          />
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 sm:hidden">
              {recentBookings.map((b) => (
                <div key={b.bookingId} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{b.studentName}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                          {b.studentId}
                        </span>
                        <WhatsAppPhoneLink phone={b.studentPhone} studentName={b.studentName} compact />
                      </div>
                    </div>
                    <Badge status={b.resultStatus} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
                    <div className="col-span-2 font-semibold text-indigo-900 flex items-center space-x-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Syllabus: {b.syllabus}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <CalendarDays className="w-3.5 h-3.5 text-brand-600" />
                      <span>
                        {b.testDate} ({b.testDay || 'N/A'})
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5 text-brand-600" />
                      <span>{b.testSlot}</span>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    {b.resultStatus === 'Pending' ? (
                      <button
                        onClick={() => {
                          setSelectedBooking(b);
                          setShowPostModal(true);
                        }}
                        className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Post Result</span>
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                        Mem: {b.memoryGrade} | Mist: {b.mistakesGrade}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50/80 text-slate-500 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200/80">
                  <tr>
                    <th className="px-5 py-3.5">Student Name</th>
                    <th className="px-5 py-3.5">Student ID</th>
                    <th className="px-5 py-3.5">Syllabus</th>
                    <th className="px-5 py-3.5">Test Date & Slot</th>
                    <th className="px-5 py-3.5">Result Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBookings.map((b) => (
                    <tr key={b.bookingId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5 space-y-1">
                        <p className="font-bold text-slate-900">{b.studentName}</p>
                        <WhatsAppPhoneLink phone={b.studentPhone} studentName={b.studentName} compact />
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">
                          {b.studentId}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-indigo-900 bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 rounded-lg text-xs">
                          {b.syllabus}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <p className="font-semibold text-slate-800">
                          {b.testDate} &ndash; {b.testDay || 'N/A'}
                        </p>
                        <p className="text-slate-500">{b.testSlot}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge status={b.resultStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {b.resultStatus === 'Pending' ? (
                          <button
                            onClick={() => {
                              setSelectedBooking(b);
                              setShowPostModal(true);
                            }}
                            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs transition-colors"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>Post Result</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center space-x-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                            <span>Mem: {b.memoryGrade} | Mist: {b.mistakesGrade}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <TeacherPostResultModal
        isOpen={showPostModal}
        onClose={() => setShowPostModal(false)}
        booking={selectedBooking}
        onSuccess={(msg) => {
          setNotification(msg);
          fetchDashboard();
        }}
      />
    </div>
  );
};
