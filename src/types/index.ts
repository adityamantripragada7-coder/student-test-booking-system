export interface User {
  id: string;
  role: 'admin' | 'student' | 'teacher';
  username?: string;
  studentId?: string;
  teacherId?: string;
  name: string;
  email?: string;
  phone?: string;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  accountStatus?: 'active' | 'inactive';
  registrationDate?: string;
}

export interface Teacher {
  _id: string;
  teacherId: string;
  name: string;
  email?: string;
  phone: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  accountStatus: 'active' | 'inactive';
  rejectionReason?: string;
  approvedAt?: string;
  registrationDate: string;
  createdAt: string;
  resultsCount?: number;
}

export interface TeacherBookingRecord {
  bookingId: string;
  studentDbId: string;
  studentId: string;
  studentName: string;
  studentPhone?: string;
  syllabus: string;
  testDate: string;
  testDay?: string;
  rawStartTime?: string;
  testSlot: string;
  slotTitle: string;
  slotLocation?: string;
  bookingStatus: string;
  bookedAt: string;
  resultId?: string | null;
  resultStatus: 'Published' | 'Pending';
  memoryGrade?: GradeType | null;
  mistakesGrade?: GradeType | null;
  teacherId?: string | null;
  teacherName?: string | null;
  dateUploaded?: string | null;
}

export interface TeacherResultRecord {
  resultId: string;
  bookingId: string;
  studentId: string;
  studentName: string;
  studentPhone?: string;
  syllabus: string;
  testDate: string;
  testDay?: string;
  rawStartTime?: string;
  testSlot: string;
  memoryGrade: GradeType;
  mistakesGrade: GradeType;
  teacherId?: string;
  teacherName?: string;
  dateUploaded: string;
  status: string;
}

export interface AdminTeacherResultRecord {
  resultId: string;
  bookingId: string;
  studentName: string;
  studentId: string;
  syllabus: string;
  phone?: string;
  testDate: string;
  testSlot: string;
  slotTitle?: string;
  slotLocation?: string;
  memoryGrade: GradeType;
  mistakesGrade: GradeType;
  resultDate: string;
  teacherDbId?: string;
  teacherId: string;
  teacherName: string;
}

export interface Student {
  _id: string;
  studentId: string;
  name: string;
  phone?: string;
  registrationDate: string;
  createdAt: string;
}

export type GradeType = 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'Retest';
export const GRADE_OPTIONS: GradeType[] = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'Retest'];
export const TEACHER_GRADE_OPTIONS: GradeType[] = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'Retest'];

export interface TestSlot {
  _id: string;
  testTitle?: string;
  testDate: string; // YYYY-MM-DD
  startTime: string;
  endTime?: string;
  capacity: number;
  bookedCount: number;
  availableSeats: number;
  status: 'Available' | 'Full' | 'Cancelled';
  location?: string;
  createdAt: string;
}

export interface Booking {
  _id: string;
  student: Student | string;
  slot: TestSlot | string;
  syllabus: string;
  status: 'active' | 'cancelled' | 'completed';
  bookedAt: string;
  createdAt: string;
}

export interface Result {
  _id: string;
  student: Student | string;
  studentId?: string;
  studentName?: string;
  studentPhone?: string;
  booking?: Booking | string;
  slot?: TestSlot | string;
  slotTitle?: string;
  slotDate?: string;
  slotTime?: string;
  syllabus?: string;
  teacher?: Teacher | string;
  teacherId?: string;
  teacherName?: string;
  submittedByRole?: 'admin' | 'teacher';
  testName: string;
  memoryGrade: GradeType;
  mistakesGrade: GradeType;
  grade?: GradeType;
  marksObtained?: number | null;
  maxMarks?: number | null;
  status: string;
  dateUploaded: string;
}

export interface BookedStudentRecord {
  bookingId: string;
  studentDbId: string;
  studentId: string;
  studentName: string;
  studentPhone?: string;
  slotId: string;
  slotTitle: string;
  slotDate: string;
  slotTime: string;
  slotLocation?: string;
  syllabus: string;
  bookingDate: string;
  bookingStatus: string;
  resultId?: string | null;
  resultStatus: 'Published' | 'Pending';
  memoryGrade?: GradeType | null;
  mistakesGrade?: GradeType | null;
  dateUploaded?: string | null;
}

export interface Question {
  _id: string;
  questionText: string;
  options: string[];
  correctOptionIndex?: number;
  explanation?: string;
  marks: number;
}

export interface Sloka {
  _id: string;
  syllabus: string;
  chapter: number;
  slokaNumber: number;
  title: string;
  sanskritText: string;
  transliteration?: string;
  englishMeaning: string;
  questions: Question[];
  isActive: boolean;
}

export interface StudentAnswerItem {
  slokaId: string;
  questionId: string;
  questionText: string;
  selectedOptionIndex: number;
  selectedOptionText: string;
  correctOptionIndex: number;
  isCorrect: boolean;
  marksAwarded: number;
  maxMarks: number;
}

export interface StudentAnswer {
  _id: string;
  student: Student | string;
  booking?: Booking | string;
  syllabus: string;
  testName: string;
  answers: StudentAnswerItem[];
  totalScore: number;
  maxScore: number;
  percentage: number;
  grade: GradeType;
  submittedAt: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  [key: string]: any;
}
