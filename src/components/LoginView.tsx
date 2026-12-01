import React, { useState } from 'react';
import { ArrowRight, BookOpen, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { UserRole } from '../types/lms';
import { BrandEmblem, ResilientImage } from './BrandEmblem';

interface LoginViewProps {
  onGoogleLogin: (preferredRoleHint: UserRole) => Promise<void>;
  isLoading: boolean;
  errorMessage: string | null;
}

const ROLE_DETAILS: Record<
  UserRole,
  {
    label: string;
    title: string;
    description: string;
    capabilities: string[];
    note: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  admin: {
    label: 'Admin',
    title: 'Administrator Sekolah',
    description:
      'Mengelola struktur akademik inti, tahun ajaran & semester, kelas, serta unggah massal data guru dan siswa.',
    capabilities: [
      'Atur Tahun Ajaran & Semester aktif',
      'Kelola Kelas, Mata Pelajaran, dan Hak Akses',
      'Unggah Data Guru & Data Siswa (Excel / CSV)',
    ],
    note: 'Akses otomatis aktif untuk akun Google Administrator resmi sekolah.',
    icon: ShieldCheck,
  },
  guru: {
    label: 'Guru',
    title: 'Dewan Guru & Wali Kelas',
    description:
      'Menyusun bahan ajar digital, menerbitkan tugas kelas, memberi nilai, dan membimbing diskusi siswa.',
    capabilities: [
      'Unggah Materi Pelajaran (PDF, Dokumen, Teks, Tautan)',
      'Buat Tugas dan Nilai Jawaban Siswa',
      'Interaksi & Tanya Jawab Real-Time dengan Siswa',
    ],
    note: 'Gunakan akun Google dengan email yang telah didaftarkan Admin pada Data Guru.',
    icon: BookOpen,
  },
  siswa: {
    label: 'Siswa',
    title: 'Peserta Didik MA Darul Falah',
    description:
      'Mengakses materi pelajaran sesuai kelas, mengumpulkan tugas tepat waktu, dan berdiskusi dengan guru.',
    capabilities: [
      'Baca & Unduh Materi Pelajaran per Mata Pelajaran',
      'Kumpulkan Tugas & Lihat Nilai Umpan Balik Guru',
      'Ajukan Pertanyaan & Berdiskusi di Forum Kelas',
    ],
    note: 'Masuk dengan email Google siswa terdaftar atau daftar mandiri ke akun siswa.',
    icon: GraduationCap,
  },
};

export function LoginView({ onGoogleLogin, isLoading, errorMessage }: LoginViewProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const activeDetail = ROLE_DETAILS[selectedRole];
  const ActiveIcon = activeDetail.icon;

  return (
    <div className="min-h-screen bg-[#F6F8F7] flex flex-col">
      <header className="w-full bg-white border-b border-slate-200 px-6 lg:px-10 py-4 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <BrandEmblem className="w-8 h-8" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            MA Darul Falah
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#portal-peran" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Portal Peran
          </a>
          <a href="#fitur-akademik" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Fitur Akademik
          </a>
          <a href="#panduan-masuk" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Panduan Masuk
          </a>
        </nav>

        <button
          type="button"
          onClick={() => void onGoogleLogin(selectedRole)}
          disabled={isLoading}
          className="px-4 py-2 text-xs font-semibold text-white bg-emerald-800 rounded-lg hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {isLoading ? 'Memproses...' : 'Masuk Portal'}
        </button>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <section
          id="fitur-akademik"
          className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[420px] lg:min-h-[600px] flex flex-col justify-end"
        >
          <ResilientImage
            src="/src/assets/images/regenerated_image_1796087055680.png"
            alt="Gedung Madrasah Aliyah Darul Falah"
            fallbackTitle="MA Darul Falah"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/15" />

          <div className="relative z-10 p-8 lg:p-10 text-white">
            <p className="text-xs font-medium text-emerald-300 mb-3">
              School Learning Management System · Madrasah Aliyah
            </p>
            <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-balance mb-4 max-w-2xl">
              Sistem Pembelajaran Terpadu MA Darul Falah
            </h1>
            <p className="text-sm lg:text-base text-slate-200 max-w-xl leading-relaxed mb-8">
              Platform akademik terpusat untuk mengelola tahun ajaran, kelas, data guru dan siswa, distribusi materi pelajaran, pengumpulan tugas, serta interaksi kelas secara real-time.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/15 text-sm">
              <div>
                <p className="font-semibold text-white">Manajemen Terstruktur</p>
                <p className="text-xs text-slate-300 mt-1">
                  Tahun ajaran, semester, kelas, dan pemetaan mata pelajaran.
                </p>
              </div>
              <div>
                <p className="font-semibold text-white">Impor Data Massal</p>
                <p className="text-xs text-slate-300 mt-1">
                  Unggah data guru, siswa (Excel/CSV), dan berkas materi ajar.
                </p>
              </div>
              <div>
                <p className="font-semibold text-white">Interaksi Langsung</p>
                <p className="text-xs text-slate-300 mt-1">
                  Penugasan, penilaian transparan, dan forum tanya jawab guru-siswa.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="portal-peran"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-3 mb-6">
              <Users className="w-5 h-5 text-emerald-800 shrink-0" />
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Masuk Portal LMS
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih peran untuk melihat hak akses lalu masuk dengan Google
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-6" role="tablist" aria-label="Pilih Peran">
              {(['admin', 'guru', 'siswa'] as UserRole[]).map((role) => {
                const active = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedRole(role)}
                    className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-emerald-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ROLE_DETAILS[role].label}
                  </button>
                );
              })}
            </div>

            <div className="border border-slate-200 rounded-xl p-5 bg-[#F8FAF9] mb-6">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-800 text-white flex items-center justify-center shrink-0">
                  <ActiveIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {activeDetail.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {activeDetail.description}
                  </p>
                </div>
              </div>

              <ul className="space-y-2 mt-4 pt-4 border-t border-slate-200">
                {activeDetail.capabilities.map((item) => (
                  <li key={item} className="text-xs text-slate-700 flex items-start gap-2">
                    <span className="text-emerald-700 font-bold" aria-hidden="true">·</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800 leading-relaxed"
              >
                <span className="font-semibold">Gagal Masuk: </span>
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              onClick={() => void onGoogleLogin(selectedRole)}
              disabled={isLoading}
              className="w-full py-3 px-4 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60"
            >
              <span>
                {isLoading
                  ? 'Menghubungkan Akun Google...'
                  : `Masuk sebagai ${activeDetail.label} dengan Google`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div id="panduan-masuk" className="mt-6 pt-5 border-t border-slate-200 text-xs text-slate-500 leading-relaxed">
            <p className="font-medium text-slate-700 mb-1">Kebijakan Hak Akses Peran</p>
            <p>{activeDetail.note}</p>
          </div>
        </section>
      </main>
    </div>
  );
}
