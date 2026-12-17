import { Router, Response } from 'express';
import { authenticateToken, requireAdmin, AuthRequest } from '../middleware/auth.js';
import { Student } from '../models/Student.js';
import { TestSlot } from '../models/TestSlot.js';
import { Booking } from '../models/Booking.js';
import { Result } from '../models/Result.js';
import { Sloka } from '../models/Sloka.js';
import { StudentAnswer } from '../models/StudentAnswer.js';
import { Teacher } from '../models/Teacher.js';
import { isDatabaseConnected } from '../db.js';

const router = Router();

const formatTimeDisplay = (timeStr?: string): string => {
  if (!timeStr) return 'N/A';
  const parts = timeStr.trim().split(':');
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1] || '00';
  if (isNaN(hours)) return timeStr;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${minutes} ${ampm}`;
};

router.get('/stats', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Persistent database is not connected. Cannot load stats.',
      });
    }

    const totalStudents = await Student.countDocuments();
    const totalTestSlots = await TestSlot.countDocuments();
    const totalBookings = await Booking.countDocuments({ status: 'active' });
    const totalResults = await Result.countDocuments();
    const totalSlokas = await Sloka.countDocuments({ isActive: true });
    const totalAnswers = await StudentAnswer.countDocuments();
    const totalTeachers = await Teacher.countDocuments();
    const pendingTeachers = await Teacher.countDocuments({ approvalStatus: 'pending' });
    const teacherResultsCount = await Result.countDocuments({ teacher: { $exists: true, $ne: null } });

    const upcomingTests = await TestSlot.find({ status: { $ne: 'Cancelled' } })
      .sort({ testDate: 1, startTime: 1 })
      .limit(5);

    const recentBookings = await Booking.find({ status: 'active' })
      .populate('student', 'studentId name')
      .populate('slot', 'testTitle testDate startTime location')
      .sort({ createdAt: -1 })
      .limit(6);

    return res.json({
      success: true,
      stats: {
        totalStudents,
        totalTestSlots,
        totalBookings,
        totalResults,
        totalSlokas,
        totalAnswers,
        totalTeachers,
        pendingTeachers,
        teacherResultsCount,
      },
      upcomingTests,
      recentBookings,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/teachers - View all registered teachers with approval & account status
router.get('/teachers', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({ success: false, message: 'Persistent database is not connected.' });
    }

    const search = ((req.query.search as string) || '').trim().toLowerCase();
    const approvalFilter = ((req.query.approvalStatus as string) || '').trim().toLowerCase();
    const accountFilter = ((req.query.accountStatus as string) || '').trim().toLowerCase();

    const [teachers, resultCounts] = await Promise.all([
      Teacher.find().select('-passwordHash').sort({ createdAt: -1 }).lean(),
      Result.aggregate([
        { $match: { teacher: { $exists: true, $ne: null } } },
        { $group: { _id: '$teacher', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map<string, number>();
    for (const row of resultCounts) {
      if (row._id) countMap.set(row._id.toString(), row.count);
    }

    const enriched = teachers.map((t: any) => ({
      ...t,
      resultsCount: countMap.get(t._id.toString()) || 0,
    }));

    let filtered = enriched;
    if (search) {
      filtered = filtered.filter(
        (t: any) =>
          t.name.toLowerCase().includes(search) ||
          t.teacherId.toLowerCase().includes(search) ||
          (t.email && t.email.toLowerCase().includes(search)) ||
          (t.phone && t.phone.toLowerCase().includes(search))
      );
    }
    if (approvalFilter) {
      filtered = filtered.filter((t: any) => t.approvalStatus === approvalFilter);
    }
    if (accountFilter) {
      filtered = filtered.filter((t: any) => t.accountStatus === accountFilter);
    }

    return res.json({
      success: true,
      teachers: filtered,
      summary: {
        total: enriched.length,
        pending: enriched.filter((t: any) => t.approvalStatus === 'pending').length,
        approved: enriched.filter((t: any) => t.approvalStatus === 'approved').length,
        rejected: enriched.filter((t: any) => t.approvalStatus === 'rejected').length,
        active: enriched.filter((t: any) => t.accountStatus === 'active' && t.approvalStatus === 'approved').length,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/admin/teachers/:id/approve
router.patch('/teachers/:id/approve', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({ success: false, message: 'Persistent database is not connected.' });
    }

    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher account not found.' });
    }

    teacher.approvalStatus = 'approved';
    teacher.accountStatus = 'active';
    teacher.rejectionReason = '';
    teacher.approvedAt = new Date();
    await teacher.save();

    return res.json({
      success: true,
      message: `Teacher ${teacher.name} (${teacher.teacherId}) has been approved and activated.`,
      teacher: {
        _id: teacher._id,
        teacherId: teacher.teacherId,
        name: teacher.name,
        email: teacher.email,
        phone: teacher.phone,
        approvalStatus: teacher.approvalStatus,
        accountStatus: teacher.accountStatus,
        approvedAt: teacher.approvedAt,
        registrationDate: teacher.registrationDate,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/admin/teachers/:id/reject
router.patch('/teachers/:id/reject', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({ success: false, message: 'Persistent database is not connected.' });
    }

    const { reason } = req.body || {};
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher account not found.' });
    }

    teacher.approvalStatus = 'rejected';
    teacher.rejectionReason = reason ? String(reason).trim() : '';
    await teacher.save();

    return res.json({
      success: true,
      message: `Teacher ${teacher.name} (${teacher.teacherId}) registration has been rejected.`,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/admin/teachers/:id/status (Activate or deactivate teacher account)
router.patch('/teachers/:id/status', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({ success: false, message: 'Persistent database is not connected.' });
    }

    const { accountStatus } = req.body || {};
    if (!['active', 'inactive'].includes(accountStatus)) {
      return res.status(400).json({ success: false, message: 'accountStatus must be "active" or "inactive".' });
    }

    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher account not found.' });
    }

    teacher.accountStatus = accountStatus;
    await teacher.save();

    return res.json({
      success: true,
      message: `Teacher ${teacher.name} (${teacher.teacherId}) is now ${accountStatus}.`,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/teacher-results - View ALL results submitted by EVERY teacher
router.get('/teacher-results', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({ success: false, message: 'Persistent database is not connected.' });
    }

    const search = ((req.query.search as string) || '').trim().toLowerCase();
    const teacherFilter = ((req.query.teacherId as string) || '').trim().toUpperCase();
    const dateFilter = ((req.query.date as string) || '').trim();
    const syllabusFilter = ((req.query.syllabus as string) || '').trim();

    const [teacherResults, teachers] = await Promise.all([
      Result.find({ teacher: { $exists: true, $ne: null } })
        .populate('student', 'studentId name phone')
        .populate('slot', 'testTitle testDate startTime endTime location')
        .populate('booking', 'syllabus bookedAt status')
        .populate('teacher', 'teacherId name email phone')
        .sort({ dateUploaded: -1 })
        .lean(),
      Teacher.find({ approvalStatus: 'approved' }).select('teacherId name').sort({ name: 1 }).lean(),
    ]);

    const mapped = teacherResults.map((r: any) => {
      const student = r.student || {};
      const slot = r.slot || {};
      const booking = r.booking || {};
      const teacher = r.teacher || {};

      const testDate = slot.testDate || r.slotDate || 'N/A';
      const rawStart = slot.startTime || '';
      const rawEnd = slot.endTime || '';
      const testSlot = rawStart
        ? `${formatTimeDisplay(rawStart)}${rawEnd ? ` - ${formatTimeDisplay(rawEnd)}` : ''}`
        : r.slotTime || 'N/A';

      return {
        resultId: r._id.toString(),
        bookingId: booking._id ? booking._id.toString() : (r.booking ? r.booking.toString() : ''),
        studentName: student.name || r.studentName || 'Student',
        studentId: student.studentId || r.studentId || 'N/A',
        syllabus: booking.syllabus || r.syllabus || r.testName || 'General Syllabus',
        phone: student.phone || r.studentPhone || '',
        testDate,
        testSlot,
        slotTitle: slot.testTitle || r.slotTitle || 'Assessment Session',
        slotLocation: slot.location || 'Main Examination Hall',
        memoryGrade: r.memoryGrade || r.grade,
        mistakesGrade: r.mistakesGrade || r.grade,
        resultDate: r.dateUploaded,
        teacherDbId: teacher._id ? teacher._id.toString() : (r.teacher ? r.teacher.toString() : ''),
        teacherId: teacher.teacherId || r.teacherId || 'N/A',
        teacherName: teacher.name || r.teacherName || 'Teacher',
      };
    });

    const availableSyllabuses = Array.from(new Set(mapped.map((m) => m.syllabus).filter(Boolean))).sort();
    const availableDates = Array.from(new Set(mapped.map((m) => m.testDate).filter((d) => d && d !== 'N/A'))).sort((a, b) => b.localeCompare(a));

    let filtered = mapped;
    if (search) {
      filtered = filtered.filter(
        (m) =>
          m.studentName.toLowerCase().includes(search) ||
          m.studentId.toLowerCase().includes(search)
      );
    }
    if (teacherFilter) {
      filtered = filtered.filter((m) => m.teacherId.toUpperCase() === teacherFilter);
    }
    if (dateFilter) {
      filtered = filtered.filter(
        (m) =>
          m.testDate === dateFilter ||
          (m.resultDate && new Date(m.resultDate).toISOString().split('T')[0] === dateFilter)
      );
    }
    if (syllabusFilter) {
      filtered = filtered.filter((m) => m.syllabus === syllabusFilter);
    }

    return res.json({
      success: true,
      results: filtered,
      totalCount: mapped.length,
      teachers,
      availableSyllabuses,
      availableDates,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
