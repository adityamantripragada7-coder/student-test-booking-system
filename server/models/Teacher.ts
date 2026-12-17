import { Schema, model, Document } from 'mongoose';

export type TeacherApprovalStatus = 'pending' | 'approved' | 'rejected';
export type TeacherAccountStatus = 'active' | 'inactive';

export interface ITeacher extends Document {
  teacherId: string;
  name: string;
  email?: string;
  phone: string;
  passwordHash: string;
  approvalStatus: TeacherApprovalStatus;
  accountStatus: TeacherAccountStatus;
  rejectionReason?: string;
  approvedAt?: Date;
  registrationDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TeacherSchema = new Schema<ITeacher>(
  {
    teacherId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      immutable: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    accountStatus: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    approvedAt: {
      type: Date,
    },
    registrationDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

TeacherSchema.index({ createdAt: -1 });
TeacherSchema.index({ approvalStatus: 1, accountStatus: 1 });

export const Teacher = model<ITeacher>('Teacher', TeacherSchema);
