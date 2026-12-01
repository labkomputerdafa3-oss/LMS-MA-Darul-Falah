import React, { useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  clampString,
  LIMITS,
  SCHOOL_ID,
} from './constants/validation';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  AcademicYear,
  Assignment,
  DiscussionMessage,
  LearningMaterial,
  NavSection,
  RoleInvite,
  SchoolClass,
  Student,
  StudentContact,
  Subject,
  Submission,
  Teacher,
  TeacherContact,
  UserProfile,
  UserRole,
} from './types/lms';
import { seedInitialSchoolData } from './utils/seedData';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { DashboardOverview } from './components/DashboardOverview';
import { AcademicYearManager } from './components/AcademicYearManager';
import { ClassManager } from './components/ClassManager';
import { TeacherManager } from './components/TeacherManager';
import { StudentManager } from './components/StudentManager';
import { SubjectManager } from './components/SubjectManager';
import { MaterialManager } from './components/MaterialManager';
import { AssignmentManager } from './components/AssignmentManager';
import { DiscussionBoard } from './components/DiscussionBoard';

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Ringkasan Akademik',
  'academic-years': 'Tahun Ajaran & Semester',
  classes: 'Manajemen Kelas',
  teachers: 'Data Guru & Unggah',
  students: 'Data Siswa & Unggah',
  subjects: 'Mata Pelajaran',
  materials: 'Materi Pelajaran',
  assignments: 'Tugas & Penilaian',
  discussions: 'Interaksi Guru & Siswa',
};

function sortByNewest<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
    const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
    return bSec - aSec;
  });
}

function sortByOldest<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
    const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
    return aSec - bSec;
  });
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);

  const [loginHint, setLoginHint] = useState<UserRole | null>(null);
  const [roleNotice, setRoleNotice] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherContacts, setTeacherContacts] = useState<TeacherContact[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentContacts, setStudentContacts] = useState<StudentContact[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [discussions, setDiscussions] = useState<DiscussionMessage[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setPreviewRole(null);
        setAuthReady(true);
        return;
      }

      try {
        const emailLower = (user.email || '').toLowerCase();
        const isBootstrappedAdmin =
          emailLower === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified;

        if (isBootstrappedAdmin) {
          const adminRef = doc(db, 'admins', user.uid);
          const adminSnap = await getDoc(adminRef);
          if (!adminSnap.exists()) {
            await setDoc(adminRef, {
              uid: user.uid,
              displayName: clampString(user.displayName || 'Admin MA Darul Falah', LIMITS.NAME_MAX),
              createdAt: serverTimestamp(),
            });
          }
        }

        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);

        const privRef = doc(db, 'users', user.uid, 'private', 'info');
        const privSnap = await getDoc(privRef);
        if (!privSnap.exists()) {
          await setDoc(privRef, {
            uid: user.uid,
            email: clampString(emailLower || 'user@madarulfalah.sch.id', LIMITS.EMAIL_MAX),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        let resolvedProfile: UserProfile;
        if (userSnap.exists()) {
          resolvedProfile = userSnap.data() as UserProfile;
        } else {
          let role: UserRole = isBootstrappedAdmin ? 'admin' : 'siswa';
          let linkedRecordId = '';
          let classId = '';
          let className = '';
          let displayName = clampString(
            user.displayName || emailLower.split('@')[0] || 'Pengguna LMS',
            LIMITS.NAME_MAX,
          );

          if (!isBootstrappedAdmin && emailLower) {
            const invitesQ = query(
              collection(db, 'roleInvites'),
              where('email', '==', emailLower),
            );
            const invitesSnap = await getDocs(invitesQ);
            if (!invitesSnap.empty) {
              const inviteDoc = invitesSnap.docs[0];
              const inviteData = inviteDoc.data() as RoleInvite;
              role = inviteData.role;
              linkedRecordId = inviteDoc.id;
              classId = inviteData.classId || '';
              className = inviteData.className || '';
              displayName = clampString(inviteData.nama || displayName, LIMITS.NAME_MAX);
            }
          }

          await setDoc(userRef, {
            uid: user.uid,
            schoolId: SCHOOL_ID,
            displayName,
            role,
            classId,
            className,
            linkedRecordId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const createdSnap = await getDoc(userRef);
          resolvedProfile = createdSnap.data() as UserProfile;

          if (loginHint && loginHint !== resolvedProfile.role) {
            setRoleNotice(
              `Akun Google (${emailLower}) masuk sebagai peran ${resolvedProfile.role.toUpperCase()} sesuai pendaftaran admin sekolah.`,
            );
          }
        }

        setUserProfile(resolvedProfile);
        setPreviewRole(resolvedProfile.role);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [loginHint]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !userProfile) return;

    const unsubs: Array<() => void> = [];

    const subscribeSchoolCol = <T,>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      sortMode: 'newest' | 'oldest' = 'newest',
    ) => {
      const q = query(collection(db, colName), where('schoolId', '==', SCHOOL_ID));
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          const rows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
          setter(
            sortMode === 'newest'
              ? sortByNewest(rows as Array<T & { createdAt?: unknown }>)
              : sortByOldest(rows as Array<T & { createdAt?: unknown }>),
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, colName),
      );
      unsubs.push(unsub);
    };

    subscribeSchoolCol<AcademicYear>('academicYears', setAcademicYears, 'newest');
    subscribeSchoolCol<SchoolClass>('classes', setClasses, 'oldest');
    subscribeSchoolCol<Teacher>('teachers', setTeachers, 'oldest');
    subscribeSchoolCol<Student>('students', setStudents, 'oldest');
    subscribeSchoolCol<Subject>('subjects', setSubjects, 'oldest');
    subscribeSchoolCol<LearningMaterial>('materials', setMaterials, 'newest');
    subscribeSchoolCol<Assignment>('assignments', setAssignments, 'newest');
    subscribeSchoolCol<DiscussionMessage>('discussions', setDiscussions, 'oldest');

    const submissionsQuery =
      userProfile.role === 'admin'
        ? query(collection(db, 'submissions'), where('schoolId', '==', SCHOOL_ID))
        : userProfile.role === 'guru'
          ? query(collection(db, 'submissions'), where('teacherUid', '==', userProfile.uid))
          : query(collection(db, 'submissions'), where('studentUid', '==', userProfile.uid));

    unsubs.push(
      onSnapshot(
        submissionsQuery,
        (snapshot) => {
          const rows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Submission);
          setSubmissions(sortByNewest(rows));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'submissions'),
      ),
    );

    if (userProfile.role === 'admin') {
      subscribeSchoolCol<TeacherContact>('teacherContacts', setTeacherContacts, 'oldest');
      subscribeSchoolCol<StudentContact>('studentContacts', setStudentContacts, 'oldest');
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, firebaseUser, userProfile]);

  const effectiveRole: UserRole = useMemo(() => {
    if (!userProfile) return 'siswa';
    if (userProfile.role === 'admin' && previewRole) return previewRole;
    return userProfile.role;
  }, [userProfile, previewRole]);

  const activeAcademicYear = useMemo(() => {
    return academicYears.find((y) => y.isActive) || academicYears[0] || null;
  }, [academicYears]);

  const handleGoogleLogin = async (preferredRoleHint: UserRole) => {
    setLoginLoading(true);
    setLoginError(null);
    setLoginHint(preferredRoleHint);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal masuk dengan Google.';
      setLoginError(msg);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveSection('overview');
    setRoleNotice(null);
  };

  const handleSelectStudentClass = async (newClassId: string) => {
    if (!userProfile) return;
    const matched = classes.find((c) => c.id === newClassId);
    if (!matched) return;
    try {
      await updateDoc(doc(db, 'users', userProfile.uid), {
        classId: matched.id,
        className: matched.name,
        updatedAt: serverTimestamp(),
      });
      setUserProfile({
        ...userProfile,
        classId: matched.id,
        className: matched.name,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userProfile.uid}`);
    }
  };

  const handleChangePreviewRole = (role: UserRole) => {
    setPreviewRole(role);
    if (role === 'siswa' && ['academic-years', 'classes', 'teachers', 'students'].includes(activeSection)) {
      setActiveSection('overview');
    }
    if (role === 'guru' && activeSection === 'academic-years') {
      setActiveSection('overview');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-emerald-800 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Memuat LMS MA Darul Falah...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !userProfile) {
    return (
      <LoginView
        onGoogleLogin={handleGoogleLogin}
        isLoading={loginLoading}
        errorMessage={loginError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F8F7] flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        userProfile={userProfile}
        effectiveRole={effectiveRole}
        onChangePreviewRole={handleChangePreviewRole}
        activeAcademicYear={activeAcademicYear}
        onSignOut={() => void handleSignOut()}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 lg:px-8 py-4 flex items-center justify-between gap-6 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">
                MA Darul Falah / {SECTION_TITLES[activeSection]}
              </p>
              <h1 className="font-display text-lg font-bold text-slate-900 truncate">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {activeAcademicYear && (
              <span className="hidden sm:inline text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                TA {activeAcademicYear.yearLabel} · {activeAcademicYear.semester}
              </span>
            )}
            <span className="text-xs font-semibold text-emerald-900 capitalize whitespace-nowrap">
              Peran: {effectiveRole}
            </span>
          </div>
        </header>

        <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 lg:px-8 py-8 space-y-6">
          {roleNotice && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4 text-xs text-slate-700">
              <span>{roleNotice}</span>
              <button
                type="button"
                onClick={() => setRoleNotice(null)}
                className="font-semibold text-emerald-800 hover:underline shrink-0"
              >
                Tutup
              </button>
            </div>
          )}

          {effectiveRole === 'siswa' && !userProfile.classId && classes.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-900">Pilih Kelas Anda</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Akun siswa Anda belum terhubung ke kelas. Pilih kelas Anda agar materi dan tugas tampil sesuai jadwal.
                </p>
              </div>
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) void handleSelectStudentClass(e.target.value);
                }}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="" disabled>
                  -- Pilih Kelas --
                </option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeSection === 'overview' && (
            <DashboardOverview
              userProfile={userProfile}
              effectiveRole={effectiveRole}
              activeAcademicYear={activeAcademicYear}
              classes={classes}
              teachers={teachers}
              students={students}
              subjects={subjects}
              materials={materials}
              assignments={assignments}
              submissions={submissions}
              discussions={discussions}
              onNavigate={setActiveSection}
              onSeedSampleData={() => seedInitialSchoolData(userProfile.uid, userProfile.displayName)}
            />
          )}

          {activeSection === 'academic-years' && effectiveRole === 'admin' && (
            <AcademicYearManager
              academicYears={academicYears}
              currentUserUid={userProfile.uid}
            />
          )}

          {activeSection === 'classes' && effectiveRole !== 'siswa' && (
            <ClassManager
              classes={classes}
              academicYears={academicYears}
              activeAcademicYear={activeAcademicYear}
              teachers={teachers}
              students={students}
              effectiveRole={effectiveRole}
            />
          )}

          {activeSection === 'teachers' && effectiveRole !== 'siswa' && (
            <TeacherManager
              teachers={teachers}
              teacherContacts={teacherContacts}
              effectiveRole={effectiveRole}
            />
          )}

          {activeSection === 'students' && effectiveRole !== 'siswa' && (
            <StudentManager
              students={students}
              studentContacts={studentContacts}
              classes={classes}
              effectiveRole={effectiveRole}
            />
          )}

          {activeSection === 'subjects' && (
            <SubjectManager
              subjects={subjects}
              classes={classes}
              teachers={teachers}
              academicYears={academicYears}
              activeAcademicYear={activeAcademicYear}
              userProfile={userProfile}
              effectiveRole={effectiveRole}
            />
          )}

          {activeSection === 'materials' && (
            <MaterialManager
              materials={materials}
              subjects={subjects}
              userProfile={userProfile}
              effectiveRole={effectiveRole}
            />
          )}

          {activeSection === 'assignments' && (
            <AssignmentManager
              assignments={assignments}
              submissions={submissions}
              subjects={subjects}
              userProfile={userProfile}
              effectiveRole={effectiveRole}
            />
          )}

          {activeSection === 'discussions' && (
            <DiscussionBoard
              discussions={discussions}
              subjects={subjects}
              userProfile={userProfile}
              effectiveRole={effectiveRole}
            />
          )}
        </main>
      </div>
    </div>
  );
}
