import dotenv from 'dotenv';
import http from 'http';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { connectDB } from '../db.js';
import { Admin } from '../models/Admin.js';
import { Student } from '../models/Student.js';
import { Teacher } from '../models/Teacher.js';
import { TestSlot } from '../models/TestSlot.js';
import { Booking } from '../models/Booking.js';
import { Result } from '../models/Result.js';
import { getJwtSecret } from '../middleware/auth.js';

dotenv.config();

async function runTests() {
  await connectDB();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address() as any;
  const baseUrl = `http://127.0.0.1:${address.port}/api`;

  const req = async (method: string, route: string, body?: any, token?: string) => {
    const res = await fetch(`${baseUrl}${route}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };

  const ts = Date.now();
  const t1Id = `TST_TCH1_${ts}`;
  const t2Id = `TST_TCH2_${ts}`;
  const stuId = `TST_STU_${ts}`;
  const createdIds = {
    teacherIds: [] as any[],
    studentIds: [] as any[],
    slotIds: [] as any[],
    bookingIds: [] as any[],
    resultIds: [] as any[],
    adminId: null as any,
  };

  try {
    console.log('▶ Starting Teacher Portal End-to-End Integration Tests...\n');

    let adminUser = await Admin.findOne({});
    if (!adminUser) {
      const hash = await bcrypt.hash('admin123', 10);
      adminUser = await Admin.create({
        username: `tst_admin_${ts}`,
        name: 'Test Admin',
        passwordHash: hash,
      });
      createdIds.adminId = adminUser._id;
    }
    const adminToken = jwt.sign(
      { id: adminUser._id, role: 'admin', username: adminUser.username, name: adminUser.name },
      getJwtSecret(),
      { expiresIn: '1h' }
    );

    // 1. Register Teacher 1 & Teacher 2
    const rFail = await req('POST', '/auth/teacher/register', {
      name: 'Teacher One',
      teacherId: t1Id,
      email: `t1_${ts}@test.edu`,
      phone: '9990001111',
      password: 'password123',
      confirmPassword: 'mismatch',
    });
    if (rFail.status !== 400) throw new Error(`Expected 400 on password mismatch, got ${rFail.status}`);

    const r1 = await req('POST', '/auth/teacher/register', {
      name: 'Prof. Ananya Deshmukh',
      teacherId: t1Id,
      phone: '9990001111',
      password: 'password123',
      confirmPassword: 'password123',
    });
    if (r1.status !== 201 || !r1.data.message.includes('Please wait for Admin approval')) {
      throw new Error(`Teacher 1 registration failed: ${JSON.stringify(r1)}`);
    }
    createdIds.teacherIds.push(r1.data.teacher.id);
    console.log('✅ 1. Teacher 1 registered without email (PENDING approval status).');

    const rDup = await req('POST', '/auth/teacher/register', {
      name: 'Duplicate',
      teacherId: t1Id,
      phone: '9990001119',
      password: 'password123',
      confirmPassword: 'password123',
    });
    if (rDup.status !== 409) throw new Error(`Expected 409 duplicate teacherId, got ${rDup.status}`);

    const r2 = await req('POST', '/auth/teacher/register', {
      name: 'Prof. Vikram Rao',
      teacherId: t2Id,
      phone: '9990002222',
      password: 'password123',
      confirmPassword: 'password123',
    });
    if (r2.status !== 201) throw new Error('Teacher 2 registration failed');
    createdIds.teacherIds.push(r2.data.teacher.id);

    // 2. Pending Teacher Login must be blocked
    const pendingLogin = await req('POST', '/auth/teacher/login', {
      teacherId: t1Id,
      password: 'password123',
    });
    if (pendingLogin.status !== 403 || !pendingLogin.data.message.includes('awaiting Admin approval')) {
      throw new Error(`Pending login should be 403 awaiting Admin approval, got ${JSON.stringify(pendingLogin)}`);
    }
    console.log('✅ 2. Pending teacher login blocked cleanly.');

    // 3. Invalid credentials
    const badLogin = await req('POST', '/auth/teacher/login', {
      teacherId: t1Id,
      password: 'wrongpassword',
    });
    if (badLogin.status !== 401) throw new Error(`Expected 401 on wrong password, got ${badLogin.status}`);

    // 4. Admin lists, rejects Teacher 2, approves Teacher 1
    const adminList = await req('GET', `/admin/teachers?search=${t1Id}`, undefined, adminToken);
    if (!adminList.data.success || adminList.data.teachers.length !== 1) {
      throw new Error('Admin teacher listing/search failed');
    }

    const rejectRes = await req(
      'PATCH',
      `/admin/teachers/${r2.data.teacher.id}/reject`,
      { reason: 'Verification incomplete' },
      adminToken
    );
    if (rejectRes.status !== 200) throw new Error('Admin reject failed');

    const rejectedLogin = await req('POST', '/auth/teacher/login', {
      teacherId: t2Id,
      password: 'password123',
    });
    if (rejectedLogin.status !== 403 || !rejectedLogin.data.message.includes('rejected')) {
      throw new Error(`Expected rejected teacher login 403, got ${JSON.stringify(rejectedLogin)}`);
    }
    console.log('✅ 3. Admin reject works and rejected teacher cannot log in.');

    const approveRes = await req('PATCH', `/admin/teachers/${r1.data.teacher.id}/approve`, {}, adminToken);
    if (approveRes.status !== 200) throw new Error('Admin approve failed');

    const teacherLogin = await req('POST', '/auth/teacher/login', {
      teacherId: t1Id,
      password: 'password123',
    });
    if (teacherLogin.status !== 200 || !teacherLogin.data.token) {
      throw new Error(`Approved teacher login failed: ${JSON.stringify(teacherLogin)}`);
    }
    const t1Token = teacherLogin.data.token;
    console.log('✅ 4. Approved teacher login succeeded.');

    // Deactivate & reactivate check
    await req('PATCH', `/admin/teachers/${r1.data.teacher.id}/status`, { accountStatus: 'inactive' }, adminToken);
    const blockedDash = await req('GET', '/teacher/dashboard', undefined, t1Token);
    if (blockedDash.status !== 403) throw new Error('Deactivated teacher should not access dashboard');
    await req('PATCH', `/admin/teachers/${r1.data.teacher.id}/status`, { accountStatus: 'active' }, adminToken);
    console.log('✅ 5. Deactivate/reactivate teacher authorization verified.');

    // 5. Create Student + 3 Bookings (past, current, future)
    const testStudent = await Student.create({
      studentId: stuId,
      name: 'Test Candidate Kavya',
      phone: '9888777666',
    });
    createdIds.studentIds.push(testStudent._id);
    const studentToken = jwt.sign(
      { id: testStudent._id, role: 'student', studentId: testStudent.studentId, name: testStudent.name },
      getJwtSecret(),
      { expiresIn: '1h' }
    );

    const stuToTeacher = await req('GET', '/teacher/bookings', undefined, studentToken);
    if (stuToTeacher.status !== 403) throw new Error('Student should not access teacher routes');

    const pastSlot = await TestSlot.create({
      testTitle: 'Past Exam Batch',
      testDate: '2025-02-15',
      startTime: '09:00',
      capacity: 10,
      bookedCount: 1,
      status: 'Available',
    });
    const todayStr = new Date().toISOString().split('T')[0];
    const currentSlot = await TestSlot.create({
      testTitle: 'Current Exam Batch',
      testDate: todayStr,
      startTime: '12:00',
      capacity: 10,
      bookedCount: 1,
      status: 'Available',
    });
    const futureSlot = await TestSlot.create({
      testTitle: 'Future Exam Batch',
      testDate: '2028-05-20',
      startTime: '16:00',
      capacity: 10,
      bookedCount: 1,
      status: 'Available',
    });
    createdIds.slotIds.push(pastSlot._id, currentSlot._id, futureSlot._id);

    const bPast = await Booking.create({
      student: testStudent._id,
      slot: pastSlot._id,
      syllabus: '1-5',
      status: 'completed',
      bookedAt: new Date('2025-02-14T10:00:00Z'),
    });
    const bCurrent = await Booking.create({
      student: testStudent._id,
      slot: currentSlot._id,
      syllabus: 'Monthly test-1',
      status: 'completed',
      bookedAt: new Date(),
    });
    const bFuture = await Booking.create({
      student: testStudent._id,
      slot: futureSlot._id,
      syllabus: 'Final Test',
      status: 'active',
      bookedAt: new Date(),
    });
    createdIds.bookingIds.push(bPast._id, bCurrent._id, bFuture._id);

    // 6. Teacher sees ALL 3 historical, current, and future bookings
    const tBookings = await req('GET', `/teacher/bookings?search=${stuId}`, undefined, t1Token);
    if (!tBookings.data.success || tBookings.data.bookings.length !== 3) {
      throw new Error(`Expected 3 bookings for student across past/present/future, got ${tBookings.data.bookings?.length}`);
    }
    console.log('✅ 6. Teacher sees all past, present, and future student bookings.');

    // 7. Teacher Result Submission validation + spoof check + per-booking isolation
    const missingMistakes = await req(
      'POST',
      '/teacher/results',
      { bookingId: bPast._id.toString(), memoryGrade: 'A' },
      t1Token
    );
    if (missingMistakes.status !== 400) throw new Error('Should reject missing Mistakes grade');

    const submitRes1 = await req(
      'POST',
      '/teacher/results',
      {
        bookingId: bPast._id.toString(),
        memoryGrade: 'A+',
        mistakesGrade: 'A',
        teacherName: 'Spoofed Teacher Name',
      },
      t1Token
    );
    if (submitRes1.status !== 201 || !submitRes1.data.message.includes('submitted successfully')) {
      throw new Error(`Submit result 1 failed: ${JSON.stringify(submitRes1)}`);
    }
    createdIds.resultIds.push(submitRes1.data.result._id);
    if (submitRes1.data.result.teacherName !== 'Prof. Ananya Deshmukh') {
      throw new Error(`Teacher name was spoofed or wrong: ${submitRes1.data.result.teacherName}`);
    }

    const dupResult = await req(
      'POST',
      '/teacher/results',
      { bookingId: bPast._id.toString(), memoryGrade: 'B', mistakesGrade: 'B' },
      t1Token
    );
    if (dupResult.status !== 409) throw new Error(`Expected 409 duplicate result on booking, got ${dupResult.status}`);

    const submitRes2 = await req(
      'POST',
      '/teacher/results',
      { bookingId: bFuture._id.toString(), memoryGrade: 'B+', mistakesGrade: 'Retest' },
      t1Token
    );
    if (submitRes2.status !== 201) throw new Error('Submit result 2 failed');
    createdIds.resultIds.push(submitRes2.data.result._id);
    console.log('✅ 7. Mandatory Memory/Mistakes validation, anti-spoofing, and separate per-booking results verified.');

    // 8. Student Portal immediately sees both teacher-published results
    const studentMyResults = await req('GET', '/results/my', undefined, studentToken);
    if (!studentMyResults.data.success || studentMyResults.data.history.length !== 2) {
      throw new Error(`Expected 2 results in student portal, got ${studentMyResults.data.history?.length}`);
    }
    if (
      studentMyResults.data.latestResult.memoryGrade !== 'B+' ||
      studentMyResults.data.latestResult.mistakesGrade !== 'Retest' ||
      studentMyResults.data.latestResult.slotDate !== '2028-05-20'
    ) {
      throw new Error(`Student latest result mismatch: ${JSON.stringify(studentMyResults.data.latestResult)}`);
    }
    console.log('✅ 8. Student Portal immediately shows teacher-published grades & booking dates.');

    // 9. Cross-teacher isolation check
    await req('PATCH', `/admin/teachers/${r2.data.teacher.id}/approve`, {}, adminToken);
    const t2Login = await req('POST', '/auth/teacher/login', { teacherId: t2Id, password: 'password123' });
    const t2Token = t2Login.data.token;
    const crossEdit = await req(
      'PUT',
      `/teacher/results/${submitRes1.data.result._id}`,
      { memoryGrade: 'C', mistakesGrade: 'C' },
      t2Token
    );
    if (crossEdit.status !== 403) {
      throw new Error(`Expected 403 when Teacher 2 tries editing Teacher 1 result, got ${crossEdit.status}`);
    }

    const ownEdit = await req(
      'PUT',
      `/teacher/results/${submitRes1.data.result._id}`,
      { memoryGrade: 'A', mistakesGrade: 'A+' },
      t1Token
    );
    if (ownEdit.status !== 200) throw new Error('Owner teacher update failed');
    console.log('✅ 9. Cross-teacher result protection and owner update verified.');

    // 10. Admin Teacher Results Monitoring endpoint
    const adminTResults = await req(
      'GET',
      `/admin/teacher-results?teacherId=${t1Id}&search=${stuId}`,
      undefined,
      adminToken
    );
    if (!adminTResults.data.success || adminTResults.data.results.length !== 2) {
      throw new Error(`Expected 2 results in admin teacher-results, got ${JSON.stringify(adminTResults.data)}`);
    }
    if (adminTResults.data.results[0].teacherName !== 'Prof. Ananya Deshmukh') {
      throw new Error('Admin teacher-results missing accurate teacherName');
    }
    console.log('✅ 10. Admin Teacher Results monitoring & filters verified.');

    // 11. Verify existing SL01 data was untouched
    const sl01 = await Student.findOne({ studentId: 'SL01' });
    if (!sl01) throw new Error('Existing student SL01 missing!');
    console.log(`✅ 11. Existing data verified intact (SL01: ${sl01.name}).\n`);

    console.log('🎉 ALL 11 TEACHER PORTAL END-TO-END TESTS PASSED!');
  } finally {
    if (createdIds.resultIds.length) await Result.deleteMany({ _id: { $in: createdIds.resultIds } });
    if (createdIds.bookingIds.length) await Booking.deleteMany({ _id: { $in: createdIds.bookingIds } });
    if (createdIds.slotIds.length) await TestSlot.deleteMany({ _id: { $in: createdIds.slotIds } });
    if (createdIds.studentIds.length) await Student.deleteMany({ _id: { $in: createdIds.studentIds } });
    if (createdIds.teacherIds.length) await Teacher.deleteMany({ _id: { $in: createdIds.teacherIds } });
    if (createdIds.adminId) await Admin.findByIdAndDelete(createdIds.adminId);
    server.close();
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('❌ TEST FAILED:', err);
  process.exit(1);
});
