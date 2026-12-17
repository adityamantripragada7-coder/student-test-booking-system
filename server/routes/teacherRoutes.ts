import { Router, Response } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { authenticateToken, requireTeacher, AuthRequest } from '../middleware/auth.js';
import { Teacher } from '../models/Teacher.js';
import { Booking } from '../models/Booking.js';
import { Result, GradeType } from '../models/Result.js';
import { isDatabaseConnected } from '../db.js';

const formatTimeDisplay = (timeStr?: string): string => {
  if (!timeStr) return 'Unscheduled Time';
  const parts = timeStr.trim().split(':');
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1] || '00';
  if (isNaN(hours)) return timeStr;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${minutes} ${ampm}`;
};

const formatDayOfWeek = (dateStr?: string): string => {
  if (!dateStr || dateStr === 'N/A') return 'N/A';
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return dt.toLocaleDateString('en-US', { weekday: 'long' });
  }
  const dt = new Date(dateStr);
  return isNaN(dt.getTime()) ? 'N/A' : dt.toLocaleDateString('en-US', { weekday: 'long' });
};

const router = Router();

const TEACHER_ALLOWED_GRADES: GradeType[] = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'Retest'];

const mapBookingWithResult = (b: any, resultMap: Map<string, any>) => {
  const student = b.student || {};
  const slot = b.slot || {};
  const bookingIdStr = b._id.toString();
  const matchedResult = resultMap.get(bookingIdStr) || null;

  const testDate = slot.testDate || (matchedResult?.slotDate) || 'N/A';
  const testDay = formatDayOfWeek(testDate);
  const rawStart = slot.startTime || '';
  const rawEnd = slot.endTime || '';
  const testSlot = rawStart
    ? `${formatTimeDisplay(rawStart)}${rawEnd ? ` - ${formatTimeDisplay(rawEnd)}` : ''}`
    : matchedResult?.slotTime || 'N/A';

  return {
    bookingId: bookingIdStr,
    studentDbId: student._id ? student._id.toString() : '',
    studentId: student.studentId || 'N/A',
    studentName: student.name || 'Unknown Student',
    studentPhone: student.phone || '',
    syllabus: b.syllabus || 'General Syllabus',
    testDate,
    testDay,
    rawStartTime: rawStart,
    testSlot,
    slotTitle: slot.testTitle || 'Assessment Session',
    slotLocation: slot.location || 'Main Examination Hall',
    bookingStatus: b.status,
    bookedAt: b.bookedAt || b.createdAt,
    resultId: matchedResult ? matchedResult._id.toString() : null,
    resultStatus: matchedResult ? 'Published' : 'Pending',
    memoryGrade: matchedResult ? matchedResult.memoryGrade || matchedResult.grade : null,
    mistakesGrade: matchedResult ? matchedResult.mistakesGrade || matchedResult.grade : null,
    teacherId: matchedResult?.teacherId || null,
    teacherName: matchedResult?.teacherName || null,
    dateUploaded: matchedResult?.dateUploaded || null,
  };
};

// All routes in this router require an authenticated, approved, active teacher
router.use(authenticateToken, requireTeacher);

// GET /api/teacher/dashboard
router.get('/dashboard', async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Persistent database is not connected.',
      });
    }

    const teacherObjectId = req.user!.id;

    const [allBookings, allBookingResults, teacherPostedCount] = await Promise.all([
      Booking.find({ status: { $ne: 'cancelled' } })
        .populate('student', 'studentId name phone')
        .populate('slot', 'testTitle testDate startTime endTime location status')
        .sort({ bookedAt: -1, createdAt: -1 })
        .lean(),
      Result.find({ booking: { $exists: true, $ne: null } })
        .select('_id booking memoryGrade mistakesGrade grade teacherId teacherName dateUploaded')
        .lean(),
      Result.countDocuments({ teacher: teacherObjectId }),
    ]);

    const resultMap = new Map<string, any>();
    for (const r of allBookingResults) {
      if (r.booking) {
        resultMap.set(r.booking.toString(), r);
      }
    }

    let pendingResults = 0;
    let totalPublishedAcrossBookings = 0;
    for (const b of allBookings) {
      if (resultMap.has(b._id.toString())) {
        totalPublishedAcrossBookings++;
      } else {
        pendingResults++;
      }
    }

    const recentBookings = allBookings.slice(0, 8).map((b) => mapBookingWithResult(b, resultMap));

    return res.json({
      success: true,
      stats: {
        totalBookings: allBookings.length,
        totalResultsPosted: teacherPostedCount,
        totalPublishedResults: totalPublishedAcrossBookings,
        pendingResults,
      },
      recentBookings,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/teacher/bookings (ALL historical, current, and future student bookings)
router.get('/bookings', async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Persistent database is not connected.',
      });
    }

    const search = ((req.query.search as string) || '').trim().toLowerCase();
    const dateFilter = ((req.query.date as string) || '').trim();
    const syllabusFilter = ((req.query.syllabus as string) || '').trim();
    const resultStatusFilter = ((req.query.resultStatus as string) || '').trim();

    const [bookings, allResults] = await Promise.all([
      Booking.find({ status: { $ne: 'cancelled' } })
        .populate('student', 'studentId name phone')
        .populate('slot', 'testTitle testDate startTime endTime location status')
        .sort({ bookedAt: -1, createdAt: -1 })
        .lean(),
      Result.find({ booking: { $exists: true, $ne: null } })
        .select('_id booking memoryGrade mistakesGrade grade teacherId teacherName dateUploaded slotDate slotTime')
        .lean(),
    ]);

    const resultMap = new Map<string, any>();
    for (const r of allResults) {
      if (r.booking) {
        resultMap.set(r.booking.toString(), r);
      }
    }

    const allRecords = bookings.map((b) => mapBookingWithResult(b, resultMap));

    // Collect distinct dates and syllabuses across all bookings for filter dropdowns
    const availableDates = Array.from(
      new Set(allRecords.map((r) => r.testDate).filter((d) => d && d !== 'N/A'))
    ).sort((a, b) => b.localeCompare(a));

    const availableSyllabuses = Array.from(
      new Set(allRecords.map((r) => r.syllabus).filter(Boolean))
    ).sort();

    let filtered = allRecords;

    if (search) {
      filtered = filtered.filter(
        (rec) =>
          rec.studentName.toLowerCase().includes(search) ||
          rec.studentId.toLowerCase().includes(search) ||
          (rec.studentPhone && rec.studentPhone.toLowerCase().includes(search))
      );
    }

    if (dateFilter) {
      filtered = filtered.filter((rec) => rec.testDate === dateFilter);
    }

    if (syllabusFilter) {
      filtered = filtered.filter((rec) => rec.syllabus === syllabusFilter);
    }

    if (resultStatusFilter) {
      filtered = filtered.filter(
        (rec) => rec.resultStatus.toLowerCase() === resultStatusFilter.toLowerCase()
      );
    }

    return res.json({
      success: true,
      bookings: filtered,
      totalCount: allRecords.length,
      pendingCount: allRecords.filter((r) => r.resultStatus === 'Pending').length,
      publishedCount: allRecords.filter((r) => r.resultStatus === 'Published').length,
      availableDates,
      availableSyllabuses,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/teacher/results (Submit result for an individual student booking)
router.post('/results', async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Persistent database is not connected.',
      });
    }

    const { bookingId, memoryGrade, mistakesGrade } = req.body;

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: 'Valid Student Booking ID is required.' });
    }

    if (!memoryGrade || !TEACHER_ALLOWED_GRADES.includes(memoryGrade.toString().trim() as GradeType)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid grade for SECTION A: MEMORY.',
      });
    }

    if (!mistakesGrade || !TEACHER_ALLOWED_GRADES.includes(mistakesGrade.toString().trim() as GradeType)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid grade for SECTION B: MISTAKES.',
      });
    }

    const validMemory = memoryGrade.toString().trim() as GradeType;
    const validMistakes = mistakesGrade.toString().trim() as GradeType;

    // Fetch exact booking with student and slot details
    const booking: any = await Booking.findById(bookingId)
      .populate('student', 'studentId name phone')
      .populate('slot', 'testTitle testDate startTime endTime location');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Student booking record not found.' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot submit result for a cancelled booking.',
      });
    }

    // Enforce 1 result per booking by default
    const existingResult = await Result.findOne({ booking: booking._id });
    if (existingResult) {
      return res.status(409).json({
        success: false,
        message: 'A result has already been submitted for this booking. You can update it from Result History.',
      });
    }

    // Record teacher identity strictly from authenticated session / DB (cannot be spoofed)
    const teacher = await Teacher.findById(req.user!.id).select('teacherId name approvalStatus accountStatus');
    if (!teacher || teacher.approvalStatus !== 'approved' || teacher.accountStatus !== 'active') {
      return res.status(403).json({ success: false, message: 'Teacher authorization failed.' });
    }

    const student = booking.student as any;
    const slot = booking.slot as any;

    if (!student || !student._id) {
      return res.status(404).json({ success: false, message: 'Student associated with this booking not found.' });
    }

    const slotTimeDisplay = slot?.startTime
      ? `${slot.startTime}${slot.endTime ? ` - ${slot.endTime}` : ''}`
      : 'N/A';

    const syllabusTag = booking.syllabus || 'General Syllabus';
    const testName = slot?.testDate ? `${syllabusTag} (${slot.testDate})` : syllabusTag;

    const createdResult = await Result.create({
      student: student._id,
      studentId: student.studentId || '',
      studentName: student.name || '',
      studentPhone: student.phone || '',
      booking: booking._id,
      slot: slot?._id || undefined,
      slotTitle: slot?.testTitle || 'Assessment Session',
      slotDate: slot?.testDate || '',
      slotTime: slotTimeDisplay,
      syllabus: syllabusTag,
      teacher: teacher._id,
      teacherId: teacher.teacherId,
      teacherName: teacher.name,
      submittedByRole: 'teacher',
      testName,
      memoryGrade: validMemory,
      mistakesGrade: validMistakes,
      grade: validMemory,
      status: 'Published',
      dateUploaded: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: 'Student test result has been submitted successfully.',
      result: createdResult,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A result has already been submitted for this booking.',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/teacher/results (Result History for the currently authenticated teacher)
router.get('/results', async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Persistent database is not connected.',
      });
    }

    const search = ((req.query.search as string) || '').trim().toLowerCase();
    const dateFilter = ((req.query.date as string) || '').trim();
    const syllabusFilter = ((req.query.syllabus as string) || '').trim();

    const results = await Result.find({ teacher: req.user!.id })
      .populate('student', 'studentId name phone')
      .populate('slot', 'testTitle testDate startTime endTime location')
      .populate('booking', 'syllabus bookedAt status')
      .sort({ dateUploaded: -1 })
      .lean();

    let formatted = results.map((r: any) => {
      const student = r.student || {};
      const slot = r.slot || {};
      const booking = r.booking || {};
      const rawStart = slot.startTime || '';
      const rawEnd = slot.endTime || '';
      const slotTime = rawStart
        ? `${formatTimeDisplay(rawStart)}${rawEnd ? ` - ${formatTimeDisplay(rawEnd)}` : ''}`
        : r.slotTime || 'N/A';

      return {
        resultId: r._id.toString(),
        bookingId: booking._id ? booking._id.toString() : (r.booking ? r.booking.toString() : ''),
        studentId: student.studentId || r.studentId || 'N/A',
        studentName: student.name || r.studentName || 'Student',
        studentPhone: student.phone || r.studentPhone || '',
        syllabus: booking.syllabus || r.syllabus || r.testName || 'General Syllabus',
        testDate: slot.testDate || r.slotDate || 'N/A',
        testSlot: slotTime,
        memoryGrade: r.memoryGrade || r.grade,
        mistakesGrade: r.mistakesGrade || r.grade,
        teacherId: r.teacherId || req.user!.teacherId,
        teacherName: r.teacherName || req.user!.name,
        dateUploaded: r.dateUploaded,
        status: r.status || 'Published',
      };
    });

    if (search) {
      formatted = formatted.filter(
        (rec) =>
          rec.studentName.toLowerCase().includes(search) ||
          rec.studentId.toLowerCase().includes(search)
      );
    }

    if (dateFilter) {
      formatted = formatted.filter(
        (rec) =>
          rec.testDate === dateFilter ||
          (rec.dateUploaded && new Date(rec.dateUploaded).toISOString().split('T')[0] === dateFilter)
      );
    }

    if (syllabusFilter) {
      formatted = formatted.filter((rec) => rec.syllabus === syllabusFilter);
    }

    return res.json({
      success: true,
      results: formatted,
      total: formatted.length,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/teacher/results/:id (Controlled update ONLY by the owning teacher)
router.put('/results/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Persistent database is not connected.',
      });
    }

    const { memoryGrade, mistakesGrade } = req.body;

    if (!memoryGrade || !TEACHER_ALLOWED_GRADES.includes(memoryGrade.toString().trim() as GradeType)) {
      return res.status(400).json({ success: false, message: 'Please select a valid grade for SECTION A: MEMORY.' });
    }

    if (!mistakesGrade || !TEACHER_ALLOWED_GRADES.includes(mistakesGrade.toString().trim() as GradeType)) {
      return res.status(400).json({ success: false, message: 'Please select a valid grade for SECTION B: MISTAKES.' });
    }

    const result = await Result.findById(req.params.id);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Result record not found.' });
    }

    // Strict ownership check: No teacher may edit another teacher's submitted result
    if (!result.teacher || result.teacher.toString() !== req.user!.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only modify results that you submitted.',
      });
    }

    result.memoryGrade = memoryGrade.toString().trim() as GradeType;
    result.mistakesGrade = mistakesGrade.toString().trim() as GradeType;
    result.grade = result.memoryGrade;
    result.dateUploaded = new Date();
    await result.save();

    return res.json({
      success: true,
      message: 'Student test result has been updated successfully.',
      result,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/teacher/profile (Update own teacher profile & optional password change)
router.put('/profile', async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Persistent database is not connected.',
      });
    }

    const { name, email, phone, currentPassword, newPassword } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Full Name is required.' });
    }
    if (email && email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid Email Address.' });
    }
    if (!phone || !phone.trim()) {
      return res.status(400).json({ success: false, message: 'Phone Number is required.' });
    }

    const teacher = await Teacher.findById(req.user!.id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher account not found.' });
    }

    const formattedEmail = email && email.trim() ? email.toLowerCase().trim() : undefined;
    if (formattedEmail && formattedEmail !== teacher.email) {
      const emailTaken = await Teacher.findOne({ email: formattedEmail, _id: { $ne: teacher._id } });
      if (emailTaken) {
        return res.status(409).json({ success: false, message: 'Email address is already in use by another teacher.' });
      }
      teacher.email = formattedEmail;
    } else if (!formattedEmail) {
      teacher.email = undefined;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: 'Current password is required to set a new password.' });
      }
      const isMatch = await bcrypt.compare(currentPassword, teacher.passwordHash);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long.' });
      }
      const salt = await bcrypt.genSalt(10);
      teacher.passwordHash = await bcrypt.hash(newPassword, salt);
    }

    teacher.name = name.trim();
    teacher.phone = phone.trim();
    await teacher.save();

    // Sync teacherName snapshot on previously posted results if name changed
    await Result.updateMany(
      { teacher: teacher._id },
      { $set: { teacherName: teacher.name } }
    );

    return res.json({
      success: true,
      message: 'Teacher profile updated successfully!',
      user: {
        id: teacher._id,
        role: 'teacher',
        teacherId: teacher.teacherId,
        name: teacher.name,
        email: teacher.email,
        phone: teacher.phone,
        approvalStatus: teacher.approvalStatus,
        accountStatus: teacher.accountStatus,
        registrationDate: teacher.registrationDate,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
