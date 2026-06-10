export interface Branch {
  id: string;
  name: string;
  location: string;
  createdAt: string;
}

export interface Student {
  id: string;
  fullName: string;
  class: string;
  gender: 'Male' | 'Female';
  guardianPhone: string;
  status: 'active' | 'inactive';
  branchId: string; // Branch membership
  createdAt: string;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface AttendanceRecord {
  studentId: string;
  status: AttendanceStatus;
  timestamp: string;
}

export interface AttendanceDay {
  date: string;
  records: AttendanceRecord[];
}

export interface FeeHistoryItem {
  action: string;
  amount: number;
  date: string;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  studentName?: string; // transient for frontend
  month: string;
  year: number;
  amount: number;
  paidAmount: number;
  status: 'paid' | 'partial' | 'unpaid';
  createdAt: string;
  updatedAt: string;
  history: FeeHistoryItem[];
}

export interface SystemSettings {
  schoolName: string;
  currency: string;
  feeAmount: number;
  attendanceRules: string;
  systemTheme: 'light' | 'dark';
  academicYear: string;
  allowSelfRegistration?: boolean;
  backupInterval?: 'daily' | 'weekly' | 'manual';
  isSetupCompleted?: boolean; // To check if school onboarding setup is complete
}

export interface User {
  id: string;
  fullName: string;
  username: string;
  password?: string;
  role: 'Administrator' | 'Teacher' | 'Accountant';
  email: string;
  branchId?: string; // Optional (specific branch or all if admin)
  lastLogin?: string;
}

export interface AuditLog {
  id: string;
  user: string;
  action: string;
  timestamp: string;
  details?: string;
}

export interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  collectedFees: number;
  pendingFees: number;
  monthlyRevenue: {
    collected: number[];
    pending: number[];
    months: string[];
  };
  attendanceDistribution: {
    present: number;
    absence: number;
    late: number;
    excused: number;
  };
}
