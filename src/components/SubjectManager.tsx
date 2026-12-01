import React, { useState } from 'react';
import { BookOpen, Plus, Search, Trash2 } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { clampString, generateDocId, LIMITS, SCHOOL_ID } from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AcademicYear,
  SchoolClass,
  Subject,
  SubjectGroup,
  Teacher,
  UserProfile,
  UserRole,
} from '../types/lms';

interface SubjectManagerProps {
  subjects: Subject[];
  classes: SchoolClass[];
  teachers: Teacher[];
  academicYears: AcademicYear[];
  activeAcademicYear: AcademicYear | null;
  userProfile: UserProfile;
  effectiveRole: UserRole;
}

export function SubjectManager({
  subjects,
  classes,
  teachers,
  academicYears,
  activeAcademicYear,
  userProfile,
  effectiveRole,
}: SubjectManagerProps) {
  const canEdit = effectiveRole === 'admin';
  const [kode, setKode] = useState('');
  const [nama, setNama] = useState('');
  const [kelompok, setKelompok] = useState<SubjectGroup>('PAI & Bahasa Arab');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || '');
  const [filterGroup, setFilterGroup] = useState<'Semua' | SubjectGroup>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveClassId = classId || classes[0]?.id || '';
  const effectiveTeacherId = teacherId || teachers[0]?.id || '';
  const effectiveYearId = activeAcademicYear?.id || academicYears[0]?.id || '';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const matchedClass = classes.find((c) => c.id === effectiveClassId);
    const matchedTeacher = teachers.find((t) => t.id === effectiveTeacherId);
    const cleanKode = clampString(kode, LIMITS.CODE_MAX).toUpperCase();
    const cleanNama = clampString(nama, LIMITS.NAME_MAX);

    if (!cleanKode || !cleanNama || !matchedClass || !effectiveYearId) {
      setFormError('Kode, Nama Mapel, Kelas, dan Tahun Ajaran wajib tersedia.');
      return;
    }

    setSaving(true);
    setFormError(null);
    const id = generateDocId('mapel');
    try {
      await setDoc(doc(db, 'subjects', id), {
        schoolId: SCHOOL_ID,
        kode: cleanKode,
        nama: cleanNama,
        kelompok,
        classId: matchedClass.id,
        className: matchedClass.name,
        teacherId: matchedTeacher?.id || '',
        teacherUid: userProfile.uid,
        teacherName: matchedTeacher?.nama || userProfile.displayName,
        academicYearId: effectiveYearId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setKode('');
      setNama('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `subjects/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'subjects', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `subjects/${id}`);
    }
  };

  const scopedSubjects =
    effectiveRole === 'siswa' && userProfile.classId
      ? subjects.filter((s) => s.classId === userProfile.classId)
      : subjects;

  const filtered = scopedSubjects.filter((s) => {
    const matchGroup = filterGroup === 'Semua' || s.kelompok === filterGroup;
    const matchSearch =
      s.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.kode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.teacherName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.className.toLowerCase().includes(searchQuery.toLowerCase());
    return matchGroup && matchSearch;
  });

  return (
    <div className="space-y-6">
      {canEdit && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <BookOpen className="w-5 h-5 text-emerald-800 shrink-0" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Tambah Mata Pelajaran
              </h2>
              <p className="text-xs text-slate-500">
                Hubungkan mata pelajaran dengan kelas dan guru pengampu pada tahun ajaran aktif.
              </p>
            </div>
          </div>

          {formError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {formError}
            </div>
          )}

          <form onSubmit={(e) => void handleCreate(e)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kode Mapel</label>
              <input
                type="text"
                required
                maxLength={24}
                value={kode}
                onChange={(e) => setKode(e.target.value)}
                placeholder="PAI-QH10"
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Mata Pelajaran</label>
              <input
                type="text"
                required
                maxLength={120}
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Al-Qur'an Hadits"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kelompok</label>
              <select
                value={kelompok}
                onChange={(e) => setKelompok(e.target.value as SubjectGroup)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="PAI & Bahasa Arab">PAI & Bahasa Arab</option>
                <option value="Umum">Umum</option>
                <option value="Peminatan">Peminatan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kelas</label>
              <select
                value={effectiveClassId}
                onChange={(e) => setClassId(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {classes.length === 0 && <option value="">Belum ada kelas</option>}
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1 min-w-0">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Guru Pengampu</label>
                <select
                  value={effectiveTeacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                >
                  {teachers.length === 0 && <option value="">Admin</option>}
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={saving || classes.length === 0 || !effectiveYearId}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? 'Simpan...' : 'Tambah'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['Semua', 'PAI & Bahasa Arab', 'Umum', 'Peminatan'] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setFilterGroup(grp)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  filterGroup === grp
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari mapel atau guru..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada mata pelajaran untuk kriteria ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Kode</th>
                  <th className="py-3 px-4">Mata Pelajaran</th>
                  <th className="py-3 px-4">Kelompok</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Guru Pengampu</th>
                  {canEdit && <th className="py-3 px-6 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-mono text-xs font-semibold text-slate-700">
                      {s.kode}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{s.nama}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{s.kelompok}</td>
                    <td className="py-3.5 px-4 text-slate-700">{s.className}</td>
                    <td className="py-3.5 px-4 text-slate-700">{s.teacherName}</td>
                    {canEdit && (
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDelete(s.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
