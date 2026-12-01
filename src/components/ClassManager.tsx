import React, { useState } from 'react';
import { Plus, School, Trash2 } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { clampString, generateDocId, LIMITS, SCHOOL_ID } from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AcademicYear,
  JurusanKelas,
  SchoolClass,
  Student,
  Teacher,
  TingkatKelas,
  UserRole,
} from '../types/lms';

interface ClassManagerProps {
  classes: SchoolClass[];
  academicYears: AcademicYear[];
  activeAcademicYear: AcademicYear | null;
  teachers: Teacher[];
  students: Student[];
  effectiveRole: UserRole;
}

export function ClassManager({
  classes,
  academicYears,
  activeAcademicYear,
  teachers,
  students,
  effectiveRole,
}: ClassManagerProps) {
  const canEdit = effectiveRole === 'admin';
  const [name, setName] = useState('');
  const [tingkat, setTingkat] = useState<TingkatKelas>('X');
  const [jurusan, setJurusan] = useState<JurusanKelas>('Umum');
  const [waliKelasName, setWaliKelasName] = useState('');
  const [capacity, setCapacity] = useState(32);
  const [filterTingkat, setFilterTingkat] = useState<'Semua' | TingkatKelas>('Semua');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedYearId = activeAcademicYear?.id || academicYears[0]?.id || '';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = clampString(name, LIMITS.SHORT_LABEL_MAX);
    if (!cleanName) {
      setFormError('Nama kelas wajib diisi.');
      return;
    }
    if (!selectedYearId) {
      setFormError('Buat Tahun Ajaran terlebih dahulu sebelum menambah kelas.');
      return;
    }

    setSaving(true);
    setFormError(null);
    const id = generateDocId('kls');
    try {
      await setDoc(doc(db, 'classes', id), {
        schoolId: SCHOOL_ID,
        name: cleanName,
        tingkat,
        jurusan,
        waliKelasName: clampString(waliKelasName, LIMITS.NAME_MAX) || 'Belum ditetapkan',
        academicYearId: selectedYearId,
        capacity: Math.min(100, Math.max(1, Number(capacity) || 30)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setName('');
      setWaliKelasName('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `classes/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'classes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `classes/${id}`);
    }
  };

  const filteredClasses =
    filterTingkat === 'Semua' ? classes : classes.filter((c) => c.tingkat === filterTingkat);

  return (
    <div className="space-y-6">
      {canEdit && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <School className="w-5 h-5 text-emerald-800 shrink-0" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Tambah Kelas Baru
              </h2>
              <p className="text-xs text-slate-500">
                Rombongan belajar tingkat X, XI, dan XII MA Darul Falah.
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Kelas
              </label>
              <input
                type="text"
                required
                maxLength={80}
                placeholder="Contoh: X-A / XI IPA 1"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tingkat
              </label>
              <select
                value={tingkat}
                onChange={(e) => setTingkat(e.target.value as TingkatKelas)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="X">Kelas X</option>
                <option value="XI">Kelas XI</option>
                <option value="XII">Kelas XII</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Peminatan / Jurusan
              </label>
              <select
                value={jurusan}
                onChange={(e) => setJurusan(e.target.value as JurusanKelas)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="Umum">Umum (Kurikulum Merdeka)</option>
                <option value="IPA">IPA</option>
                <option value="IPS">IPS</option>
                <option value="Keagamaan">Keagamaan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Wali Kelas
              </label>
              <input
                type="text"
                list="wali-kelas-options"
                maxLength={120}
                placeholder="Nama wali kelas"
                value={waliKelasName}
                onChange={(e) => setWaliKelasName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
              <datalist id="wali-kelas-options">
                {teachers.map((t) => (
                  <option key={t.id} value={t.nama} />
                ))}
              </datalist>
            </div>

            <div className="flex items-end gap-2">
              <div className="w-24">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kapasitas
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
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
          <h3 className="font-display text-base font-bold text-slate-900">
            Daftar Kelas ({filteredClasses.length})
          </h3>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['Semua', 'X', 'XI', 'XII'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilterTingkat(lvl)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  filterTingkat === lvl
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl === 'Semua' ? 'Semua Tingkat' : `Kelas ${lvl}`}
              </button>
            ))}
          </div>
        </div>

        {filteredClasses.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada kelas terdaftar untuk filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Nama Kelas</th>
                  <th className="py-3 px-4">Tingkat / Jurusan</th>
                  <th className="py-3 px-4">Wali Kelas</th>
                  <th className="py-3 px-4 text-right">Siswa / Kapasitas</th>
                  {canEdit && <th className="py-3 px-6 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredClasses.map((cls) => {
                  const count = students.filter((s) => s.classId === cls.id).length;
                  return (
                    <tr key={cls.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-semibold text-slate-900">{cls.name}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        Tingkat {cls.tingkat} · {cls.jurusan}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{cls.waliKelasName}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                        {count} / {cls.capacity}
                      </td>
                      {canEdit && (
                        <td className="py-3.5 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDelete(cls.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
