import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { GradeType, TEACHER_GRADE_OPTIONS, TeacherBookingRecord } from '../types';
import { Modal } from './Modal';
import { Badge } from './Badge';
import { WhatsAppPhoneLink } from './WhatsAppPhoneLink';
import {
  AlertCircle,
  CheckCircle2,
  Send,
  Star,
  User,
  BookOpen,
  CalendarDays,
  Clock,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';

interface TeacherPostResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: TeacherBookingRecord | null;
  editResultId?: string | null;
  initialMemoryGrade?: GradeType | '';
  initialMistakesGrade?: GradeType | '';
  onSuccess: (message: string) => void;
}

export const TeacherPostResultModal: React.FC<TeacherPostResultModalProps> = ({
  isOpen,
  onClose,
  booking,
  editResultId = null,
  initialMemoryGrade = '',
  initialMistakesGrade = '',
  onSuccess,
}) => {
  const { user } = useAuth();
  const [memoryGrade, setMemoryGrade] = useState<GradeType | ''>('');
  const [mistakesGrade, setMistakesGrade] = useState<GradeType | ''>('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMemoryGrade(initialMemoryGrade || '');
      setMistakesGrade(initialMistakesGrade || '');
      setErrorMsg('');
      setConfirmStep(false);
      setSubmitting(false);
    }
  }, [isOpen, booking?.bookingId, editResultId, initialMemoryGrade, initialMistakesGrade]);

  if (!booking) return null;

  const isEditMode = !!editResultId;

  const handleProceedToConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!memoryGrade && !mistakesGrade) {
      setErrorMsg('Both SECTION A: MEMORY and SECTION B: MISTAKES are mandatory. Please select one grade in each section.');
      return;
    }
    if (!memoryGrade) {
      setErrorMsg('Please select a grade in SECTION A: MEMORY before submitting.');
      return;
    }
    if (!mistakesGrade) {
      setErrorMsg('Please select a grade in SECTION B: MISTAKES before submitting.');
      return;
    }

    setConfirmStep(true);
  };

  const handleConfirmedSubmit = async () => {
    if (!memoryGrade || !mistakesGrade) return;

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = isEditMode
        ? await api.put(`/teacher/results/${editResultId}`, {
            memoryGrade,
            mistakesGrade,
          })
        : await api.post('/teacher/results', {
            bookingId: booking.bookingId,
            memoryGrade,
            mistakesGrade,
          });

      if (res.success) {
        onSuccess(res.message || 'Student test result has been submitted successfully.');
        onClose();
      } else {
        setErrorMsg(res.message || 'Failed to submit student test result.');
        setConfirmStep(false);
      }
    } catch (err: any) {
      setErrorMsg('Server connection error while submitting result.');
      setConfirmStep(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        confirmStep
          ? 'Confirm Result Submission'
          : isEditMode
          ? 'Update Student Test Result'
          : 'Post Student Test Result'
      }
      subtitle={
        confirmStep
          ? 'Please review the selected evaluation grades carefully before finalizing.'
          : 'Evaluate both compulsory Memory and Mistakes sections for this booking.'
      }
      maxWidth="lg"
      footer={
        confirmStep ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
            <span className="text-xs text-slate-600 font-medium">
              Recorded Teacher: <strong className="text-slate-900">{user?.name}</strong> ({user?.teacherId})
            </span>
            <div className="flex items-center space-x-2.5 justify-end">
              <button
                type="button"
                onClick={() => setConfirmStep(false)}
                disabled={submitting}
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Go Back</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmedSubmit}
                disabled={submitting}
                className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition-all active:scale-98 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{submitting ? 'Submitting...' : 'Confirm & Submit Result'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
            <div className="text-xs font-semibold">
              {!memoryGrade || !mistakesGrade ? (
                <span className="inline-flex items-center space-x-1.5 text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-xl border border-amber-200">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Select both Memory & Mistakes grades</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1.5 text-emerald-800 bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    Memory: <strong>{memoryGrade}</strong> | Mistakes: <strong>{mistakesGrade}</strong>
                  </span>
                </span>
              )}
            </div>

            <div className="flex items-center space-x-2.5 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="teacherResultForm"
                className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-md hover:shadow-lg transition-all active:scale-98 focus:ring-4 focus:ring-brand-500/20"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>{isEditMode ? 'Update Result' : 'Submit Result'}</span>
              </button>
            </div>
          </div>
        )
      }
    >
      {confirmStep ? (
        <div className="space-y-5">
          <div className="p-4 sm:p-5 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-3">
            <div className="flex items-center space-x-2 text-brand-700 font-bold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Submission Verification Summary</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3 rounded-xl border border-blue-100">
                <span className="text-slate-400 block">Student</span>
                <p className="font-bold text-slate-900 text-sm">
                  {booking.studentName}{' '}
                  <span className="font-mono text-xs text-brand-700 bg-brand-50 px-1.5 py-0.5 rounded ml-1">
                    {booking.studentId}
                  </span>
                </p>
              </div>
              <div className="bg-white p-3 rounded-xl border border-blue-100">
                <span className="text-slate-400 block">Syllabus & Schedule</span>
                <p className="font-bold text-slate-900">{booking.syllabus}</p>
                <p className="text-slate-500">
                  {booking.testDate} &bull; {booking.testSlot}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-2xl text-center space-y-2">
              <div className="flex items-center justify-center space-x-1 text-xs font-bold text-slate-800">
                <span>SECTION A: MEMORY</span>
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              </div>
              <div>
                <Badge status={memoryGrade} className="text-base px-4 py-1" />
              </div>
            </div>

            <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-2xl text-center space-y-2">
              <div className="flex items-center justify-center space-x-1 text-xs font-bold text-slate-800">
                <span>SECTION B: MISTAKES</span>
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              </div>
              <div>
                <Badge status={mistakesGrade} className="text-base px-4 py-1" />
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 text-center">
            Once confirmed, the result will be permanently linked to booking ID{' '}
            <code className="font-mono text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
              {booking.bookingId.slice(-8)}
            </code>{' '}
            and immediately published to the student&apos;s portal.
          </p>
        </div>
      ) : (
        <form id="teacherResultForm" onSubmit={handleProceedToConfirm} className="space-y-5">
          {/* Student & Booking Context Card */}
          <div className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-white border border-slate-200 text-brand-600">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Student Candidate
                  </span>
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900">{booking.studentName}</h4>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2.5 py-1 rounded-lg">
                  {booking.studentId}
                </span>
                <WhatsAppPhoneLink phone={booking.studentPhone} studentName={booking.studentName} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 text-xs">
              <div className="flex items-center space-x-1.5 text-indigo-950 font-semibold bg-indigo-50/80 px-2.5 py-1.5 rounded-xl border border-indigo-200/60">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate">{booking.syllabus}</span>
              </div>
              <div className="flex items-center space-x-1.5 text-slate-700 font-semibold bg-white px-2.5 py-1.5 rounded-xl border border-slate-200/60">
                <CalendarDays className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                <span>{booking.testDate}</span>
              </div>
              <div className="flex items-center space-x-1.5 text-slate-700 font-semibold bg-white px-2.5 py-1.5 rounded-xl border border-slate-200/60">
                <Clock className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                <span className="truncate">{booking.testSlot}</span>
              </div>
            </div>
          </div>

          {/* SECTION A: MEMORY */}
          <div className="p-4 bg-gradient-to-br from-amber-50/40 to-slate-50 rounded-2xl border border-amber-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center space-x-1.5">
                <span>SECTION A: MEMORY</span>
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span className="text-rose-600 text-xs font-bold">* Mandatory</span>
              </label>
              <span className="text-[11px] font-medium text-slate-500">Select one grade</span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {TEACHER_GRADE_OPTIONS.map((g) => {
                const isSelected = memoryGrade === g;
                return (
                  <button
                    key={`mem-${g}`}
                    type="button"
                    onClick={() => {
                      setMemoryGrade(g);
                      setErrorMsg('');
                    }}
                    className={`py-2.5 px-2 text-center rounded-xl text-xs sm:text-sm font-bold transition-all ${
                      isSelected
                        ? g === 'Retest'
                          ? 'bg-rose-600 text-white shadow-md ring-2 ring-rose-600/30'
                          : 'bg-brand-600 text-white shadow-md ring-2 ring-brand-600/30'
                        : g === 'Retest'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-brand-300 hover:bg-brand-50/40'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION B: MISTAKES */}
          <div className="p-4 bg-gradient-to-br from-indigo-50/40 to-slate-50 rounded-2xl border border-indigo-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center space-x-1.5">
                <span>SECTION B: MISTAKES</span>
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span className="text-rose-600 text-xs font-bold">* Mandatory</span>
              </label>
              <span className="text-[11px] font-medium text-slate-500">Select one grade</span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {TEACHER_GRADE_OPTIONS.map((g) => {
                const isSelected = mistakesGrade === g;
                return (
                  <button
                    key={`mist-${g}`}
                    type="button"
                    onClick={() => {
                      setMistakesGrade(g);
                      setErrorMsg('');
                    }}
                    className={`py-2.5 px-2 text-center rounded-xl text-xs sm:text-sm font-bold transition-all ${
                      isSelected
                        ? g === 'Retest'
                          ? 'bg-rose-600 text-white shadow-md ring-2 ring-rose-600/30'
                          : 'bg-brand-600 text-white shadow-md ring-2 ring-brand-600/30'
                        : g === 'Retest'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-brand-300 hover:bg-brand-50/40'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recorded Teacher Identity Banner */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs text-slate-600">
            <span>Authenticated Evaluator:</span>
            <span className="font-bold text-slate-900">
              {user?.name} ({user?.teacherId})
            </span>
          </div>

          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs sm:text-sm text-rose-700 flex items-center space-x-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
};
