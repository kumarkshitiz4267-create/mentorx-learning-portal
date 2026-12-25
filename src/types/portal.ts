export type UserRole = 'student' | 'admin' | 'parent';

export type DocVisibility = 'published' | 'restricted' | 'draft';

export type DocType =
  | 'Handwritten Short Notes'
  | 'Concept Guide'
  | 'Formula Sheet'
  | 'Practice Worksheet';

export type ClassLevel =
  | 'Class 5'
  | 'Class 6'
  | 'Class 7'
  | 'Class 8'
  | 'Class 9'
  | 'Class 10';

export type SubjectName = 'Mathematics' | 'Science';

export type StudentRoute = 'student-dashboard' | 'library' | 'demo-booking' | 'reader';
export type AdminRoute = 'admin-documents' | 'admin-chapters' | 'admin-bookings' | 'library' | 'reader';
export type ParentRoute = 'parent-overview' | 'parent-report' | 'demo-booking';
export type AppRoute = StudentRoute | AdminRoute | ParentRoute;

export interface Chapter {
  id: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  number: number;
  title: string;
  summary: string;
  estimatedMinutes: number;
  progressPercent: number;
}

export interface StudyDocument {
  id: string;
  title: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  chapterId: string;
  docType: DocType;
  description: string;
  visibility: DocVisibility;
  source: 'sample' | 'uploaded';
  sampleKey?: string;
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  updatedAt: string;
  authorLabel: string;
  tags?: string[];
}

export interface RecentAccessEntry {
  documentId: string;
  chapterId: string;
  accessedAt: string;
  lastPage: number;
}

export interface LearningActivity {
  id: string;
  title: string;
  subject: SubjectName;
  chapterTitle: string;
  activityType: '1:1 Session' | 'Practice Set' | 'Weekly Review' | 'Concept Check';
  scheduledFor: string;
  status: 'Upcoming' | 'Completed';
}

export interface MentorFeedback {
  id: string;
  mentorName: string;
  subject: SubjectName;
  date: string;
  note: string;
  focusArea: string;
}

export interface WeeklyReport {
  id: string;
  weekLabel: string;
  preparedOn: string;
  sessionsCompleted: number;
  sessionsPlanned: number;
  notesReviewed: number;
  practiceSubmitted: number;
  summary: string;
  strengths: string[];
  areasToPractice: string[];
  nextWeekPlan: string[];
}

export interface DemoBooking {
  id: string;
  parentName: string;
  studentName: string;
  classLevel: ClassLevel;
  subjectInterest: 'Mathematics' | 'Science' | 'Both Mathematics & Science';
  contactNumber: string;
  preferredDate: string;
  message: string;
  submittedAt: string;
}

export interface PortalState {
  chapters: Chapter[];
  documents: StudyDocument[];
  recentAccess: RecentAccessEntry[];
  completedDocIds: string[];
  bookings: DemoBooking[];
  activities: LearningActivity[];
  mentorFeedback: MentorFeedback[];
  weeklyReports: WeeklyReport[];
}
