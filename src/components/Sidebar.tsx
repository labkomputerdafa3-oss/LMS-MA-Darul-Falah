import React from 'react';
import {
  BookOpen,
  CalendarRange,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  School,
  Users,
  X,
} from 'lucide-react';
import { AcademicYear, NavSection, UserProfile, UserRole } from '../types/lms';
import { BrandEmblem } from './BrandEmblem';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  userProfile: UserProfile;
  effectiveRole: UserRole;
  onChangePreviewRole: (role: UserRole) => void;
  activeAcademicYear: AcademicYear | null;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSection;
  label: string;
  roles: UserRole[];
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Ringkasan', roles: ['admin', 'guru', 'siswa'], icon: LayoutDashboard },
  { id: 'academic-years', label: 'Tahun Ajaran', roles: ['admin'], icon: CalendarRange },
  { id: 'classes', label: 'Kelas', roles: ['admin', 'guru'], icon: School },
  { id: 'teachers', label: 'Data Guru', roles: ['admin', 'guru'], icon: Users },
  { id: 'students', label: 'Data Siswa', roles: ['admin', 'guru'], icon: GraduationCap },
  { id: 'subjects', label: 'Mata Pelajaran', roles: ['admin', 'guru', 'siswa'], icon: BookOpen },
  { id: 'materials', label: 'Materi Pelajaran', roles: ['admin', 'guru', 'siswa'], icon: FileText },
  { id: 'assignments', label: 'Tugas & Nilai', roles: ['admin', 'guru', 'siswa'], icon: ClipboardList },
  { id: 'discussions', label: 'Interaksi Kelas', roles: ['admin', 'guru', 'siswa'], icon: MessageSquare },
];

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin Sekolah',
  guru: 'Guru Pengampu',
  siswa: 'Siswa',
};

export function Sidebar({
  activeSection,
  onSelectSection,
  userProfile,
  effectiveRole,
  onChangePreviewRole,
  activeAcademicYear,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(effectiveRole));

  const content = (
    <aside className="w-[260px] h-full bg-white border-r border-slate-200 flex flex-col justify-between select-none">
      <div>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <BrandEmblem className="w-8 h-8 shrink-0" />
            <span className="font-display text-base font-bold text-slate-900 truncate">
              MA Darul Falah
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-100 bg-[#F8FAF9]">
          <p className="text-[11px] font-medium text-slate-500">Tahun Ajaran Aktif</p>
          <p className="text-xs font-semibold text-slate-900 mt-0.5 font-mono tabular-nums truncate">
            {activeAcademicYear
              ? `${activeAcademicYear.yearLabel} · Semester ${activeAcademicYear.semester}`
              : 'Belum diatur Admin'}
          </p>
        </div>

        <nav className="p-3 space-y-1" aria-label="Menu Utama LMS">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-800' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 space-y-3">
        {userProfile.role === 'admin' && (
          <div>
            <p className="text-[11px] font-medium text-slate-500 mb-1.5">
              Mode Pratinjau Peran
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['admin', 'guru', 'siswa'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => onChangePreviewRole(role)}
                  className={`py-1 px-2 text-[11px] font-semibold rounded-md transition-colors capitalize whitespace-nowrap ${
                    effectiveRole === role
                      ? 'bg-white text-emerald-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {userProfile.displayName}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {ROLE_LABELS[effectiveRole]}
              {userProfile.className ? ` · ${userProfile.className}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Keluar Akun"
            aria-label="Keluar Akun"
            className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-screen sticky top-0 shrink-0">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/40" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
