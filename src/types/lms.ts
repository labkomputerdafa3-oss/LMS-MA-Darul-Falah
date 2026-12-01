export type UserRole = 'admin' | 'guru' | 'siswa';
export type SemesterType = 'Ganjil' | 'Genap';
export type TingkatKelas = 'X' | 'XI' | 'XII';
export type JurusanKelas = 'IPA' | 'IPS' | 'Keagamaan' | 'Umum';
export type TeacherStatus = 'Aktif' | 'Nonaktif';
export type StudentStatus = 'Aktif' | 'Lulus' | 'Pindah';
export type SubjectGroup = 'PAI & Bahasa Arab' | 'Umum' | 'Peminatan';
export type MaterialContentType = 'dokumen' | 'teks' | 'tautan';
export type AssignmentStatus = 'Aktif' | 'Ditutup';
export type SubmissionStatus = 'Dikumpulkan' | 'Dinilai';
export type DiscussionTopicType = 'diskusi' | 'pertanyaan' | 'pengumuman';

export type NavSection =
  | 'overview'
  | 'academic-years'
  | 'classes'
  | 'teachers'
  | 'students'
  | 'subjects'
  | 'materials'
  | 'assignments'
  | 'discussions';

export interface UserProfile {
  uid: string;
  schoolId: string;
  displayName: string;
  role: UserRole;
  classId: string;
  className: string;
  linkedRecordId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoleInvite {
  id: string;
  schoolId: string;
  email: string;
  role: 'guru' | 'siswa';
  recordId: string;
  nama: string;
  classId: string;
  className: string;
}

export interface AcademicYear {
  id: string;
  schoolId: string;
  yearLabel: string;
  semester: SemesterType;
  isActive: boolean;
  startDate: string;
  endDate: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolClass {
  id: string;
  schoolId: string;
  name: string;
  tingkat: TingkatKelas;
  jurusan: JurusanKelas;
  waliKelasName: string;
  academicYearId: string;
  capacity: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Teacher {
  id: string;
  schoolId: string;
  nip: string;
  nama: string;
  mataPelajaranUtama: string;
  status: TeacherStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherContact {
  id: string;
  schoolId: string;
  teacherId: string;
  email: string;
  noHp: string;
}

export interface Student {
  id: string;
  schoolId: string;
  nisn: string;
  nama: string;
  classId: string;
  className: string;
  jenisKelamin: 'L' | 'P';
  tahunMasuk: string;
  status: StudentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentContact {
  id: string;
  schoolId: string;
  studentId: string;
  email: string;
  noHp: string;
}

export interface Subject {
  id: string;
  schoolId: string;
  kode: string;
  nama: string;
  kelompok: SubjectGroup;
  classId: string;
  className: string;
  teacherId: string;
  teacherUid: string;
  teacherName: string;
  academicYearId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningMaterial {
  id: string;
  schoolId: string;
  title: string;
  description: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  className: string;
  academicYearId: string;
  teacherUid: string;
  teacherName: string;
  contentType: MaterialContentType;
  contentBody: string;
  fileName: string;
  fileMimeType: string;
  fileSize: number;
  fileDataBase64: string;
  externalUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Assignment {
  id: string;
  schoolId: string;
  title: string;
  instructions: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  className: string;
  academicYearId: string;
  teacherUid: string;
  teacherName: string;
  dueDate: string;
  maxScore: number;
  status: AssignmentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Submission {
  id: string;
  schoolId: string;
  assignmentId: string;
  assignmentTitle: string;
  subjectId: string;
  classId: string;
  teacherUid: string;
  studentUid: string;
  studentName: string;
  answerText: string;
  fileName: string;
  fileDataBase64: string;
  status: SubmissionStatus;
  score: number;
  feedback: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DiscussionMessage {
  id: string;
  schoolId: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  className: string;
  authorUid: string;
  authorName: string;
  authorRole: UserRole;
  topicType: DiscussionTopicType;
  title: string;
  message: string;
  parentId: string;
  isResolved: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}
