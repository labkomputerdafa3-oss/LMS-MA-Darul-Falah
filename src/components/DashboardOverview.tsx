import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  Database,
  FileText,
  GraduationCap,
  MessageSquare,
  School,
  Users,
} from 'lucide-react';
import {
  AcademicYear,
  Assignment,
  DiscussionMessage,
  LearningMaterial,
  NavSection,
  SchoolClass,
  Student,
  Subject,
  Submission,
  Teacher,
  UserProfile,
  UserRole,
} from '../types/lms';
import { ResilientImage } from './BrandEmblem';

interface DashboardOverviewProps {
  userProfile: UserProfile;
  effectiveRole: UserRole;
  activeAcademicYear: AcademicYear | null;
  classes: SchoolClass[];
  teachers: Teacher[];
  students: Student[];
  subjects: Subject[];
  materials: LearningMaterial[];
  assignments: Assignment[];
  submissions: Submission[];
  discussions: DiscussionMessage[];
  onNavigate: (section: NavSection) => void;
  onSeedSampleData: () => Promise<void>;
}

export function DashboardOverview({
  userProfile,
  effectiveRole,
  activeAcademicYear,
  classes,
  teachers,
  students,
  subjects,
  materials,
  assignments,
  submissions,
  discussions,
  onNavigate,
  onSeedSampleData,
}: DashboardOverviewProps) {
  const [seeding, setSeeding] = useState(false);

  const visibleSubjects =
    effectiveRole === 'siswa' && userProfile.classId
      ? subjects.filter((s) => s.classId === userProfile.classId)
      : subjects;

  const visibleMaterials =
    effectiveRole === 'siswa' && userProfile.classId
      ? materials.filter((m) => m.classId === userProfile.classId)
      : materials;

  const visibleAssignments =
    effectiveRole === 'siswa' && userProfile.classId
      ? assignments.filter((a) => a.classId === userProfile.classId)
      : assignments;

  const visibleDiscussions = discussions.filter((d) => !d.parentId);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSampleData();
    } finally {
      setSeeding(false);
    }
  };

  const kpis =
    effectiveRole === 'siswa'
      ? [
          { label: 'Mata Pelajaran', value: visibleSubjects.length, sub: userProfile.className || 'Semua Kelas' },
          { label: 'Materi Tersedia', value: visibleMaterials.length, sub: 'Siap dibaca & diunduh' },
          { label: 'Tugas Aktif', value: visibleAssignments.filter((a) => a.status === 'Aktif').length, sub: `${submissions.length} sudah dikumpulkan` },
          { label: 'Topik Diskusi', value: visibleDiscussions.length, sub: 'Forum guru & siswa' },
        ]
      : [
          { label: 'Kelas Terdaftar', value: classes.length, sub: activeAcademicYear ? `TA ${activeAcademicYear.yearLabel}` : 'Belum ada TA' },
          { label: 'Guru & Siswa', value: teachers.length + students.length, sub: `${teachers.length} guru · ${students.length} siswa` },
          { label: 'Mata Pelajaran', value: subjects.length, sub: `${materials.length} materi terunggah` },
          { label: 'Tugas & Diskusi', value: assignments.length + visibleDiscussions.length, sub: `${assignments.length} tugas · ${visibleDiscussions.length} topik` },
        ];

  return (
    <div className="space-y-8">
      {userProfile.role === 'admin' && classes.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Mulai Cepat: Inisialisasi Data Akademik MA Darul Falah
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Basis data sekolah masih kosong. Anda dapat mengisi contoh Tahun Ajaran, Kelas, Guru, Siswa, Mata Pelajaran, Materi, dan Tugas secara otomatis dalam satu klik atau memasukkannya secara manual.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSeed()}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            <span>{seeding ? 'Mengisi Data...' : 'Isi Data Awal Sekolah'}</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className="font-mono tabular-nums text-3xl font-bold text-slate-900 mt-2">
              {kpi.value}
            </p>
            <p className="text-xs text-slate-500 mt-1.5 truncate">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="h-52 relative overflow-hidden bg-slate-100">
            <ResilientImage
              src="/src/assets/images/classroom_learning_cover_1796085760995.jpg"
              alt="Kegiatan belajar siswa MA Darul Falah"
              fallbackTitle="Portal Pembelajaran MA Darul Falah"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-800 mb-1">
                {activeAcademicYear
                  ? `Tahun Ajaran ${activeAcademicYear.yearLabel} · Semester ${activeAcademicYear.semester}`
                  : 'Periode Akademik Belum Aktif'}
              </p>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Akses Cepat Modul Pembelajaran
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Gunakan pintasan di bawah untuk mengelola atau membuka aktivitas belajar mengajar MA Darul Falah.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => onNavigate('materials')}
                className="flex items-center justify-between px-3.5 py-2.5 bg-[#F8FAF9] hover:bg-emerald-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 transition-colors"
              >
                <span className="flex items-center gap-2 truncate">
                  <FileText className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                  <span className="truncate">Materi Ajar</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="flex items-center justify-between px-3.5 py-2.5 bg-[#F8FAF9] hover:bg-emerald-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 transition-colors"
              >
                <span className="flex items-center gap-2 truncate">
                  <ClipboardList className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                  <span className="truncate">Tugas & Nilai</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('discussions')}
                className="flex items-center justify-between px-3.5 py-2.5 bg-[#F8FAF9] hover:bg-emerald-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 transition-colors"
              >
                <span className="flex items-center gap-2 truncate">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                  <span className="truncate">Interaksi Kelas</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {effectiveRole !== 'siswa' ? (
                <button
                  type="button"
                  onClick={() => onNavigate('students')}
                  className="flex items-center justify-between px-3.5 py-2.5 bg-[#F8FAF9] hover:bg-emerald-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 transition-colors"
                >
                  <span className="flex items-center gap-2 truncate">
                    <GraduationCap className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                    <span className="truncate">Data Siswa</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="flex items-center justify-between px-3.5 py-2.5 bg-[#F8FAF9] hover:bg-emerald-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 transition-colors"
                >
                  <span className="flex items-center gap-2 truncate">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                    <span className="truncate">Mata Pelajaran</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
              <h3 className="font-display text-base font-bold text-slate-900">
                Tugas Terbaru
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 whitespace-nowrap"
              >
                Lihat Semua
              </button>
            </div>

            {visibleAssignments.length === 0 ? (
              <p className="text-sm text-slate-500 py-6">
                Belum ada tugas yang diterbitkan untuk periode aktif.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {visibleAssignments.slice(0, 4).map((task) => (
                  <div key={task.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {task.subjectName} · {task.className} · {task.teacherName}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-mono tabular-nums text-slate-700">
                        Batas {task.dueDate}
                      </p>
                      <p
                        className={`text-xs font-medium mt-0.5 ${
                          task.status === 'Aktif' ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {task.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
              <h3 className="font-display text-base font-bold text-slate-900">
                Diskusi & Pengumuman Terkini
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('discussions')}
                className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 whitespace-nowrap"
              >
                Buka Forum
              </button>
            </div>

            {visibleDiscussions.length === 0 ? (
              <p className="text-sm text-slate-500 py-6">
                Belum ada diskusi kelas. Mulai topik pertama antara guru dan siswa.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {visibleDiscussions.slice(0, 3).map((disc) => (
                  <div key={disc.id} className="py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {disc.title}
                      </p>
                      <span className="text-xs text-slate-500 whitespace-nowrap shrink-0 capitalize">
                        {disc.topicType}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-1">{disc.message}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {disc.authorName} ({disc.authorRole}) · {disc.subjectName} · {disc.className}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {effectiveRole === 'admin' && (
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <School className="w-3.5 h-3.5 text-slate-400" />
                <span>Kelola struktur tahun ajaran, kelas, dan impor spreadsheet di menu kiri.</span>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('teachers')}
                className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:text-emerald-900"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Unggah Data Guru/Siswa</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
