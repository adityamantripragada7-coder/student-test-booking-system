import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { Teacher } from '../models/Teacher.js';

dotenv.config();

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'admin' | 'student' | 'teacher';
    username?: string;
    studentId?: string;
    teacherId?: string;
    name?: string;
  };
}

export const getJwtSecret = (): string => {
  return process.env.JWT_SECRET || 'fallback-dev-jwt-secret-do-not-use-in-prod';
};

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as any;
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ success: false, message: 'Invalid or expired authentication token.' });
  }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied. Admin privileges required.' });
  }
  next();
};

export const requireStudent = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'student') {
    return res.status(403).json({ success: false, message: 'Access denied. Student privileges required.' });
  }
  next();
};

export const requireTeacher = async (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'teacher') {
    return res.status(403).json({ success: false, message: 'Access denied. Teacher privileges required.' });
  }

  try {
    const teacher = await Teacher.findById(req.user.id).select('-passwordHash');
    if (!teacher) {
      return res.status(401).json({ success: false, message: 'Teacher account not found.' });
    }
    if (teacher.approvalStatus === 'pending') {
      return res.status(403).json({ success: false, message: 'Your account is awaiting Admin approval.' });
    }
    if (teacher.approvalStatus === 'rejected') {
      return res.status(403).json({ success: false, message: 'Your teacher registration has been rejected by the Administrator.' });
    }
    if (teacher.accountStatus !== 'active') {
      return res.status(403).json({ success: false, message: 'Your teacher account has been deactivated by the Administrator.' });
    }

    // Keep req.user teacher identity strictly synchronized with database record
    req.user.teacherId = teacher.teacherId;
    req.user.name = teacher.name;
    next();
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Authorization check failed.' });
  }
};
