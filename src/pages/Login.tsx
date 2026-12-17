import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { GraduationCap, ShieldCheck, UserCheck, AlertCircle, CheckCircle2, UserPlus, BookOpenCheck, Clock } from 'lucide-react';
import { Modal } from '../components/Modal';

interface LoginProps {
  initialTab?: 'student' | 'teacher' | 'admin';
  initialTeacherMode?: 'login' | 'register';
}

export const Login: React.FC<LoginProps> = ({ initialTab = 'student', initialTeacherMode = 'login' }) => {
  const [activeTab, setActiveTab] = useState<'student' | 'teacher' | 'admin'>(initialTab);
  const [studentMode, setStudentMode] = useState<'login' | 'register'>('login');
  const [teacherMode, setTeacherMode] = useState<'login' | 'register'>(initialTeacherMode);

  // Student Login Form State
  const [studentIdInput, setStudentIdInput] = useState('');
  const [studentError, setStudentError] = useState('');
  const [studentLoading, setStudentLoading] = useState(false);

  // Student Registration Form State
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  // Teacher Login Form State
  const [teacherIdInput, setTeacherIdInput] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [teacherLoginError, setTeacherLoginError] = useState('');
  const [teacherPendingNotice, setTeacherPendingNotice] = useState('');
  const [teacherLoginLoading, setTeacherLoginLoading] = useState(false);

  // Teacher Registration Form State
  const [tRegName, setTRegName] = useState('');
  const [tRegId, setTRegId] = useState('');
  const [tRegPhone, setTRegPhone] = useState('');
  const [tRegPassword, setTRegPassword] = useState('');
  const [tRegConfirmPassword, setTRegConfirmPassword] = useState('');
  const [tRegError, setTRegError] = useState('');
  const [tRegSuccess, setTRegSuccess] = useState('');
  const [tRegLoading, setTRegLoading] = useState(false);

  // Admin Login Form State
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  // Admin Setup Modal State
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [setupUsername, setSetupUsername] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [setupError, setSetupError] = useState('');
  const [setupSuccess, setSetupSuccess] = useState('');
  const [setupLoading, setSetupLoading] = useState(false);

  const { loginAdmin, loginStudent, loginTeacher, refreshSetupStatus } = useAuth();
  const navigate = useNavigate();

  // Handle Student Login
  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError('');

    if (!studentIdInput.trim()) {
      setStudentError('Please enter your assigned Student ID.');
      return;
    }

    setStudentLoading(true);
    try {
      const res = await api.post('/auth/student/login', {
        studentId: studentIdInput.trim(),
      });

      if (res.success && res.token && res.user) {
        loginStudent(res.token, res.user);
        navigate('/student');
      } else {
        setStudentError(res.message || 'Login failed. Please check your Student ID.');
      }
    } catch (err: any) {
      setStudentError('Server connection error. Please try again.');
    } finally {
      setStudentLoading(false);
    }
  };

  // Handle Student Registration
  const handleStudentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    if (!regName.trim()) {
      setRegError('Full Name is required.');
      return;
    }

    if (!regPhone.trim()) {
      setRegError('Mobile number is required.');
      return;
    }

    setRegLoading(true);
    try {
      const res = await api.post('/auth/student/register', {
        name: regName.trim(),
        phone: regPhone.trim(),
      });

      if (res.success && res.token && res.user) {
        setRegSuccess(`Registration successful! Your Student ID is ${res.studentId}.`);
        loginStudent(res.token, res.user);
        setTimeout(() => {
          navigate('/student');
        }, 1200);
      } else {
        setRegError(res.message || 'Registration failed. Please try again.');
      }
    } catch (err: any) {
      setRegError('Server connection error. Please try again.');
    } finally {
      setRegLoading(false);
    }
  };

  // Handle Teacher Login
  const handleTeacherLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeacherLoginError('');
    setTeacherPendingNotice('');

    if (!teacherIdInput.trim() || !teacherPassword) {
      setTeacherLoginError('Teacher ID and password are required.');
      return;
    }

    setTeacherLoginLoading(true);
    try {
      const res = await api.post('/auth/teacher/login', {
        teacherId: teacherIdInput.trim(),
        password: teacherPassword,
      });

      if (res.success && res.token && res.user) {
        loginTeacher(res.token, res.user);
        navigate('/teacher');
      } else if (res.approvalStatus === 'pending') {
        setTeacherPendingNotice(res.message || 'Your account is awaiting Admin approval.');
      } else {
        setTeacherLoginError(res.message || 'Invalid Teacher ID or password.');
      }
    } catch (err: any) {
      setTeacherLoginError('Server connection error. Please try again.');
    } finally {
      setTeacherLoginLoading(false);
    }
  };

  // Handle Teacher Registration
  const handleTeacherRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setTRegError('');
    setTRegSuccess('');

    if (!tRegName.trim()) {
      setTRegError('Teacher Full Name is required.');
      return;
    }
    if (!tRegId.trim()) {
      setTRegError('Teacher ID is required.');
      return;
    }
    if (!tRegPhone.trim()) {
      setTRegError('Phone Number is required.');
      return;
    }
    if (tRegPassword.length < 6) {
      setTRegError('Password must be at least 6 characters long.');
      return;
    }
    if (tRegPassword !== tRegConfirmPassword) {
      setTRegError('Password and Confirm Password do not match.');
      return;
    }

    setTRegLoading(true);
    try {
      const res = await api.post('/auth/teacher/register', {
        name: tRegName.trim(),
        teacherId: tRegId.trim(),
        phone: tRegPhone.trim(),
        password: tRegPassword,
        confirmPassword: tRegConfirmPassword,
      });

      if (res.success) {
        setTRegSuccess(
          res.message || 'Your registration has been submitted successfully. Please wait for Admin approval.'
        );
        setTRegName('');
        setTRegId('');
        setTRegPhone('');
        setTRegPassword('');
        setTRegConfirmPassword('');
      } else {
        setTRegError(res.message || 'Registration failed. Please check your details.');
      }
    } catch (err: any) {
      setTRegError('Server connection error. Please try again.');
    } finally {
      setTRegLoading(false);
    }
  };

  // Handle Admin Login
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');

    if (!adminUsername.trim() || !adminPassword) {
      setAdminError('Username and password are required.');
      return;
    }

    setAdminLoading(true);
    try {
      const res = await api.post('/auth/admin/login', {
        username: adminUsername.trim(),
        password: adminPassword,
      });

      if (res.success && res.token && res.user) {
        loginAdmin(res.token, res.user);
        navigate('/admin');
      } else {
        setAdminError(res.message || 'Invalid administrator credentials.');
      }
    } catch (err: any) {
      setAdminError('Server connection error. Please try again.');
    } finally {
      setAdminLoading(false);
    }
  };

  // Handle Initial Admin Setup Submit
  const handleAdminSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    setSetupSuccess('');

    if (!setupUsername.trim() || !setupPassword || !setupName.trim()) {
      setSetupError('Username, password, and full name are required.');
      return;
    }

    setSetupLoading(true);
    try {
      const res = await api.post('/auth/admin/setup', {
        username: setupUsername.trim(),
        password: setupPassword,
        name: setupName.trim(),
        email: setupEmail.trim(),
        setupSecret: setupSecret.trim(),
      });

      if (res.success && res.token && res.user) {
        setSetupSuccess('Admin account setup successfully! Logging in...');
        loginAdmin(res.token, res.user);
        await refreshSetupStatus();
        setTimeout(() => {
          setShowSetupModal(false);
          navigate('/admin');
        }, 1000);
      } else {
        setSetupError(res.message || 'Setup failed. Check secret key and inputs.');
      }
    } catch (err: any) {
      setSetupError('Server error during admin setup.');
    } finally {
      setSetupLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="p-3 bg-brand-600 text-white rounded-2xl shadow-md">
            <GraduationCap className="w-9 h-9" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900">
          Student Test Booking System
        </h2>
        <p className="mt-1 text-center text-sm text-slate-500">
          Educational Examination & Assessment Management
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg px-4">
        <div className="bg-white py-8 px-4 shadow-md border border-slate-200 sm:rounded-2xl sm:px-8">
          {/* Main Role Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 mb-6 border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('student')}
              className={`flex items-center justify-center space-x-1.5 py-2.5 px-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'student'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">Student</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('teacher')}
              className={`flex items-center justify-center space-x-1.5 py-2.5 px-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'teacher'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpenCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="truncate">Teacher</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`flex items-center justify-center space-x-1.5 py-2.5 px-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'admin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0" />
              <span className="truncate">Admin</span>
            </button>
          </div>

          {/* Student Sub-Tabs (Sign In vs Register) */}
          {activeTab === 'student' && (
            <div className="space-y-5">
              <div className="flex rounded-lg bg-slate-50 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setStudentMode('login');
                    setStudentError('');
                    setRegError('');
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    studentMode === 'login'
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Student Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudentMode('register');
                    setStudentError('');
                    setRegError('');
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    studentMode === 'register'
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  New Registration
                </button>
              </div>

              {studentMode === 'login' ? (
                /* Student Login Form */
                <form onSubmit={handleStudentLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Assigned Student ID
                    </label>
                    <div className="relative rounded-xl shadow-2xs">
                      <input
                        type="text"
                        value={studentIdInput}
                        onChange={(e) => setStudentIdInput(e.target.value)}
                        placeholder="e.g. SL01"
                        className="block w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium uppercase transition-colors"
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Enter your unique Student ID (e.g. SL01, SL02).
                    </p>
                  </div>

                  {studentError && (
                    <div className="flex items-center space-x-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{studentError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={studentLoading}
                    className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 disabled:opacity-50 transition-colors"
                  >
                    {studentLoading ? 'Authenticating...' : 'Sign In as Student'}
                  </button>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">First time here?</span>
                    <button
                      type="button"
                      onClick={() => setStudentMode('register')}
                      className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                    >
                      Register as New Student &rarr;
                    </button>
                  </div>
                </form>
              ) : (
                /* Student Registration Form */
                <form onSubmit={handleStudentRegister} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Dattaji"
                      className="block w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="e.g. 6303169489"
                      className="block w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium transition-colors"
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Your unique Student ID (e.g. SL02) will be generated and saved permanently in MongoDB Atlas.
                    </p>
                  </div>

                  {regError && (
                    <div className="flex items-center space-x-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{regError}</span>
                    </div>
                  )}

                  {regSuccess && (
                    <div className="flex items-center space-x-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>{regSuccess}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={regLoading}
                    className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 disabled:opacity-50 transition-colors"
                  >
                    {regLoading ? 'Registering...' : 'Register & Enter Portal'}
                  </button>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Already registered?</span>
                    <button
                      type="button"
                      onClick={() => setStudentMode('login')}
                      className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                    >
                      Sign In with Student ID &rarr;
                    </button>
                  </div>
                </form>
              )}

              {/* Student Security Note */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 leading-relaxed">
                <p className="font-medium text-slate-700 mb-0.5">ℹ️ Permanent Cloud Storage:</p>
                All student registrations and test bookings are permanently stored in MongoDB Atlas with automated cloud synchronization.
              </div>
            </div>
          )}

          {/* Teacher Portal Tab (Sign In vs Registration) */}
          {activeTab === 'teacher' && (
            <div className="space-y-5">
              <div className="flex rounded-lg bg-slate-50 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setTeacherMode('login');
                    setTeacherLoginError('');
                    setTeacherPendingNotice('');
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    teacherMode === 'login'
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Teacher Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTeacherMode('register');
                    setTRegError('');
                    setTRegSuccess('');
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    teacherMode === 'register'
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Teacher Registration
                </button>
              </div>

              {teacherMode === 'login' ? (
                <form onSubmit={handleTeacherLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Teacher ID
                    </label>
                    <input
                      type="text"
                      value={teacherIdInput}
                      onChange={(e) => setTeacherIdInput(e.target.value)}
                      placeholder="e.g. TCH01"
                      className="block w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium uppercase transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Password
                    </label>
                    <input
                      type="password"
                      value={teacherPassword}
                      onChange={(e) => setTeacherPassword(e.target.value)}
                      placeholder="••••••••"
                      className="block w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium transition-colors"
                    />
                  </div>

                  {teacherPendingNotice && (
                    <div className="flex items-start space-x-2 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium">
                      <Clock className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                      <span>{teacherPendingNotice}</span>
                    </div>
                  )}

                  {teacherLoginError && (
                    <div className="flex items-start space-x-2 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{teacherLoginError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={teacherLoginLoading}
                    className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 disabled:opacity-50 transition-colors"
                  >
                    {teacherLoginLoading ? 'Authenticating...' : 'Sign In as Teacher'}
                  </button>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">New instructor?</span>
                    <button
                      type="button"
                      onClick={() => setTeacherMode('register')}
                      className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                    >
                      Register as Teacher &rarr;
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleTeacherRegister} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Teacher Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={tRegName}
                      onChange={(e) => setTRegName(e.target.value)}
                      placeholder="e.g. Prof. Sharma"
                      className="block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Teacher ID *
                      </label>
                      <input
                        type="text"
                        required
                        value={tRegId}
                        onChange={(e) => setTRegId(e.target.value)}
                        placeholder="e.g. TCH01"
                        className="block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium uppercase transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={tRegPhone}
                        onChange={(e) => setTRegPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                        className="block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Password *
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={tRegPassword}
                        onChange={(e) => setTRegPassword(e.target.value)}
                        placeholder="Min. 6 chars"
                        className="block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Confirm Password *
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={tRegConfirmPassword}
                        onChange={(e) => setTRegConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium transition-colors"
                      />
                    </div>
                  </div>

                  {tRegError && (
                    <div className="flex items-start space-x-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{tRegError}</span>
                    </div>
                  )}

                  {tRegSuccess && (
                    <div className="flex items-start space-x-2 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                      <span>{tRegSuccess}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={tRegLoading}
                    className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 disabled:opacity-50 transition-colors"
                  >
                    {tRegLoading ? 'Submitting Registration...' : 'Submit Teacher Registration'}
                  </button>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Already approved?</span>
                    <button
                      type="button"
                      onClick={() => setTeacherMode('login')}
                      className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                    >
                      Sign In as Teacher &rarr;
                    </button>
                  </div>
                </form>
              )}

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 leading-relaxed">
                <p className="font-medium text-slate-700 mb-0.5">ℹ️ Admin Approval Required:</p>
                New teacher registrations remain in <strong>Pending</strong> status until verified and approved by the Administrator.
              </div>
            </div>
          )}

          {/* Admin Login Form */}
          {activeTab === 'admin' && (
            <form onSubmit={handleAdminLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Admin Username
                </label>
                <input
                  type="text"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  placeholder="admin"
                  className="block w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm font-medium transition-colors"
                />
              </div>

              {adminError && (
                <div className="flex items-center space-x-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{adminError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={adminLoading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 disabled:opacity-50 transition-colors"
              >
                {adminLoading ? 'Authenticating...' : 'Sign In as Administrator'}
              </button>

              {/* Initial Setup Banner / Button */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">First time setup?</span>
                <button
                  type="button"
                  onClick={() => setShowSetupModal(true)}
                  className="font-semibold text-brand-600 hover:text-brand-700 hover:underline flex items-center space-x-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Setup Admin Account</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Admin Initial Setup Modal */}
      <Modal
        isOpen={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        title="Initial Administrator Setup"
        maxWidth="md"
      >
        <form onSubmit={handleAdminSetupSubmit} className="space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            Create the primary administrator account for this system. If an admin user already exists in MongoDB, the correct <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-800 font-mono">ADMIN_SETUP_SECRET</code> key is required.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={setupName}
              onChange={(e) => setSetupName(e.target.value)}
              placeholder="System Administrator"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
            <input
              type="text"
              required
              value={setupUsername}
              onChange={(e) => setSetupUsername(e.target.value)}
              placeholder="admin"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Optional)</label>
            <input
              type="email"
              value={setupEmail}
              onChange={(e) => setSetupEmail(e.target.value)}
              placeholder="admin@institution.edu"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={setupPassword}
              onChange={(e) => setSetupPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              One-Time Setup Secret Key
            </label>
            <input
              type="password"
              value={setupSecret}
              onChange={(e) => setSetupSecret(e.target.value)}
              placeholder="Enter ADMIN_SETUP_SECRET"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {setupError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{setupError}</span>
            </div>
          )}

          {setupSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{setupSuccess}</span>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowSetupModal(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={setupLoading}
              className="px-4 py-2 text-xs font-semibold text-white bg-brand-600 rounded-lg hover:bg-brand-700 disabled:opacity-50"
            >
              {setupLoading ? 'Creating Account...' : 'Complete Admin Setup'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
