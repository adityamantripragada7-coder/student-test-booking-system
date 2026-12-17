import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { Teacher } from '../../types';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TableSkeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import {
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  UserCheck,
  Power,
  Mail,
  Phone,
  Calendar,
  RefreshCw,
  Award,
} from 'lucide-react';

export const AdminTeachers: React.FC = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [approvalFilter, setApprovalFilter] = useState('');
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, active: 0 });
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [viewingTeacher, setViewingTeacher] = useState<Teacher | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Teacher | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchTeachers = async (qSearch = search, qApproval = approvalFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (qSearch) params.set('search', qSearch);
      if (qApproval) params.set('approvalStatus', qApproval);

      const res = await api.get(`/admin/teachers?${params.toString()}`);
      if (res.success) {
        setTeachers(res.teachers || []);
        if (res.summary) setSummary(res.summary);
      } else {
        setNotification({ type: 'error', message: res.message || 'Failed to load teachers.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Failed to connect to server.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const handleApprove = async (teacher: Teacher) => {
    setActionLoadingId(teacher._id);
    try {
      const res = await api.patch(`/admin/teachers/${teacher._id}/approve`);

      if (res.success) {
        setNotification({ type: 'success', message: res.message || 'Teacher approved successfully.' });
        fetchTeachers();
      } else {
        setNotification({ type: 'error', message: res.message || 'Approval failed.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Server error while approving teacher.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectTarget) return;
    setActionLoadingId(rejectTarget._id);
    try {
      const res = await api.patch(`/admin/teachers/${rejectTarget._id}/reject`, {
        reason: rejectionReason.trim(),
      });

      if (res.success) {
        setNotification({ type: 'success', message: res.message || 'Teacher rejected.' });
        setRejectTarget(null);
        setRejectionReason('');
        fetchTeachers();
      } else {
        setNotification({ type: 'error', message: res.message || 'Rejection failed.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Server error while rejecting teacher.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleAccountStatus = async (teacher: Teacher) => {
    const nextStatus = teacher.accountStatus === 'active' ? 'inactive' : 'active';
    setActionLoadingId(teacher._id);
    try {
      const res = await api.patch(`/admin/teachers/${teacher._id}/status`, {
        accountStatus: nextStatus,
      });

      if (res.success) {
        setNotification({ type: 'success', message: res.message || 'Account status updated.' });
        fetchTeachers();
      } else {
        setNotification({ type: 'error', message: res.message || 'Status update failed.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Server error updating teacher status.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {notification && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between text-xs sm:text-sm font-medium shadow-xs ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="font-bold px-2">
            &times;
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-brand-600 mb-1">
            <UserCheck className="w-4 h-4" />
            <span>Instructor Governance</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Teacher Management</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Review teacher registrations, approve or reject portal access, and manage active instructor accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2 text-center">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Total</span>
            <span className="text-base font-extrabold text-slate-900">{summary.total}</span>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2 text-center">
            <span className="text-[10px] font-bold uppercase text-amber-700 block">Pending</span>
            <span className="text-base font-extrabold text-amber-800">{summary.pending}</span>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-3.5 py-2 text-center">
            <span className="text-[10px] font-bold uppercase text-emerald-700 block">Approved</span>
            <span className="text-base font-extrabold text-emerald-800">{summary.approved}</span>
          </div>
          <div className="bg-rose-50 border border-rose-200 rounded-2xl px-3.5 py-2 text-center">
            <span className="text-[10px] font-bold uppercase text-rose-700 block">Rejected</span>
            <span className="text-base font-extrabold text-rose-800">{summary.rejected}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              fetchTeachers(e.target.value, approvalFilter);
            }}
            placeholder="Search by Teacher ID, Name, Email, or Phone..."
            className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 bg-slate-50/50"
          />
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={approvalFilter}
            onChange={(e) => {
              setApprovalFilter(e.target.value);
              fetchTeachers(search, e.target.value);
            }}
            className="px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
          >
            <option value="">All Approval Statuses</option>
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <button
            onClick={() => fetchTeachers(search, approvalFilter)}
            className="p-2.5 text-slate-500 hover:text-brand-600 bg-slate-50 rounded-xl border border-slate-200"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Table / Cards */}
      {loading ? (
        <TableSkeleton rows={5} cols={7} />
      ) : teachers.length === 0 ? (
        <EmptyState
          title="No Teachers Registered"
          description="No teacher registrations matched your search or filter criteria."
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:hidden">
            {teachers.map((t) => (
              <div key={t._id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{t.name}</h3>
                    <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded mt-1 inline-block">
                      {t.teacherId}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge status={t.approvalStatus} />
                    <Badge status={t.accountStatus} />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                  {t.email && (
                    <p className="text-slate-700 flex items-center space-x-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{t.email}</span>
                    </p>
                  )}
                  <p className="text-slate-700 flex items-center space-x-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t.phone}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setViewingTeacher(t)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl"
                  >
                    Details
                  </button>
                  {t.approvalStatus !== 'approved' && (
                    <button
                      onClick={() => handleApprove(t)}
                      disabled={actionLoadingId === t._id}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-xl"
                    >
                      Approve
                    </button>
                  )}
                  {t.approvalStatus !== 'rejected' && (
                    <button
                      onClick={() => {
                        setRejectTarget(t);
                        setRejectionReason('');
                      }}
                      disabled={actionLoadingId === t._id}
                      className="px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl"
                    >
                      Reject
                    </button>
                  )}
                  {t.approvalStatus === 'approved' && (
                    <button
                      onClick={() => handleToggleAccountStatus(t)}
                      disabled={actionLoadingId === t._id}
                      className={`px-3 py-1.5 text-xs font-bold rounded-xl border ${
                        t.accountStatus === 'active'
                          ? 'text-amber-700 bg-amber-50 border-amber-200'
                          : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                      }`}
                    >
                      {t.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden sm:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-4">Teacher ID</th>
                    <th className="px-5 py-4">Full Name</th>
                    <th className="px-5 py-4">Contact Details</th>
                    <th className="px-5 py-4">Approval Status</th>
                    <th className="px-5 py-4">Account Status</th>
                    <th className="px-5 py-4">Results Posted</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teachers.map((t) => (
                    <tr key={t._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-4">
                        <span className="font-mono font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded">
                          {t.teacherId}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{t.name}</p>
                        <p className="text-[11px] text-slate-400">
                          Reg: {new Date(t.registrationDate).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-5 py-4 space-y-0.5">
                        <p className="font-mono text-slate-700">{t.phone}</p>
                        {t.email && <p className="text-[11px] text-slate-500">{t.email}</p>}
                      </td>
                      <td className="px-5 py-4">
                        <Badge status={t.approvalStatus} />
                      </td>
                      <td className="px-5 py-4">
                        <Badge status={t.accountStatus} />
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center space-x-1 font-bold text-slate-700">
                          <Award className="w-3.5 h-3.5 text-brand-600" />
                          <span>{t.resultsCount || 0}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => setViewingTeacher(t)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50"
                          title="View Teacher Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {t.approvalStatus !== 'approved' && (
                          <button
                            onClick={() => handleApprove(t)}
                            disabled={actionLoadingId === t._id}
                            className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        )}

                        {t.approvalStatus !== 'rejected' && (
                          <button
                            onClick={() => {
                              setRejectTarget(t);
                              setRejectionReason('');
                            }}
                            disabled={actionLoadingId === t._id}
                            className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        )}

                        {t.approvalStatus === 'approved' && (
                          <button
                            onClick={() => handleToggleAccountStatus(t)}
                            disabled={actionLoadingId === t._id}
                            className={`inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border disabled:opacity-50 ${
                              t.accountStatus === 'active'
                                ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200'
                                : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{t.accountStatus === 'active' ? 'Deactivate' : 'Activate'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Teacher Details Modal */}
      <Modal
        isOpen={!!viewingTeacher}
        onClose={() => setViewingTeacher(null)}
        title="Teacher Profile Details"
        maxWidth="md"
      >
        {viewingTeacher && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{viewingTeacher.name}</h3>
                <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded mt-1 inline-block">
                  {viewingTeacher.teacherId}
                </span>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <Badge status={viewingTeacher.approvalStatus} />
                <Badge status={viewingTeacher.accountStatus} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 flex items-center space-x-1">
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Address</span>
                </span>
                <p className="font-semibold text-slate-900 mt-0.5 break-all">{viewingTeacher.email || 'Not provided'}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 flex items-center space-x-1">
                  <Phone className="w-3.5 h-3.5" />
                  <span>Phone Number</span>
                </span>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">{viewingTeacher.phone}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Registration Date</span>
                </span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {new Date(viewingTeacher.registrationDate).toLocaleString()}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <span className="text-slate-400 flex items-center space-x-1">
                  <Award className="w-3.5 h-3.5" />
                  <span>Total Results Posted</span>
                </span>
                <p className="font-extrabold text-brand-700 text-sm mt-0.5">
                  {viewingTeacher.resultsCount || 0}
                </p>
              </div>
            </div>

            {viewingTeacher.rejectionReason && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
                <strong>Rejection Reason:</strong> {viewingTeacher.rejectionReason}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject Teacher Modal */}
      <Modal
        isOpen={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Reject Teacher Registration"
        maxWidth="sm"
        footer={
          <div className="flex justify-end space-x-2.5 w-full">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleRejectConfirm}
              disabled={!!actionLoadingId}
              className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl disabled:opacity-50"
            >
              {actionLoadingId ? 'Rejecting...' : 'Confirm Reject'}
            </button>
          </div>
        }
      >
        {rejectTarget && (
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 leading-relaxed">
              Are you sure you want to reject registration for{' '}
              <strong className="text-slate-900">
                {rejectTarget.name} ({rejectTarget.teacherId})
              </strong>
              ? They will be prevented from logging into the Teacher Portal.
            </p>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Rejection Reason (Optional)</label>
              <input
                type="text"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Invalid instructor credentials"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:border-brand-500"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
