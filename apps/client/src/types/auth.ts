export type UserRole = 'student' | 'admin';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  branch: string | null;
  semester: number | null;
  college: string | null;
  createdAt: string | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface StudentRegistrationInput extends LoginInput {
  fullName: string;
  branch: string;
  semester: number;
  college: string;
}

export interface AdminOverview {
  studentCount: number;
  adminCount: number;
  totalActiveAccounts: number;
}
