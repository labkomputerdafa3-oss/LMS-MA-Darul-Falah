import React, { useState } from 'react';
import { CalendarRange, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { clampString, generateDocId, LIMITS, SCHOOL_ID } from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AcademicYear, SemesterType } from '../types/lms';

interface AcademicYearManagerProps {
  academicYears: AcademicYear[];
  currentUserUid: string;
}

export function AcademicYearManager({ academicYears, currentUserUid }: AcademicYearManagerProps) {
  const [yearLabel, setYearLabel] = useState('2025/2026');
  const [semester, setSemester] = useState<SemesterType>('Ganjil');
  const [startDate, setStartDate] = useState('2025-07-14');
  const [endDate, setEndDate] = useState('2025-12-20');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = clampString(yearLabel, 32);
    if (cleanLabel.length < 4) {
      setFormError('Tahun ajaran minimal 4 karakter (contoh: 2025/2026).');
      return;
    }

    setSaving(true);
    setFormError(null);
    const id = generateDocId('ta');

    try {
      if (isActive) {
        const batch = writeBatch(db);
        for (const existing of academicYears) {
          if (existing.isActive) {
            batch.update(doc(db, 'academicYears', existing.id), {
              isActive: false,
              updatedAt: serverTimestamp(),
            });
          }
        }
        batch.set(doc(db, 'academicYears', id), {
          schoolId: SCHOOL_ID,
          yearLabel: cleanLabel,
          semester,
          isActive: true,
          startDate: clampString(startDate, 20) || '2025-07-01',
          endDate: clampString(endDate, 20) || '2025-12-31',
          createdBy: currentUserUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } else {
        await setDoc(doc(db, 'academicYears', id), {
          schoolId: SCHOOL_ID,
          yearLabel: cleanLabel,
          semester,
          isActive: false,
          startDate: clampString(startDate, 20) || '2025-07-01',
          endDate: clampString(endDate, 20) || '2025-12-31',
          createdBy: currentUserUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setYearLabel('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `academicYears/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSetActive = async (target: AcademicYear) => {
    const batch = writeBatch(db);
    for (const item of academicYears) {
      if (item.id === target.id && !item.isActive) {
        batch.update(doc(db, 'academicYears', item.id), {
          isActive: true,
          updatedAt: serverTimestamp(),
        });
      } else if (item.id !== target.id && item.isActive) {
        batch.update(doc(db, 'academicYears', item.id), {
          isActive: false,
          updatedAt: serverTimestamp(),
        });
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `academicYears/${target.id}`);
    }
  };

  const handleToggleSemester = async (target: AcademicYear) => {
    const nextSemester: SemesterType = target.semester === 'Ganjil' ? 'Genap' : 'Ganjil';
    try {
      await updateDoc(doc(db, 'academicYears', target.id), {
        semester: nextSemester,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `academicYears/${target.id}`);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'academicYears', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `academicYears/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <CalendarRange className="w-5 h-5 text-emerald-800 shrink-0" />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Tambah Tahun Ajaran & Semester
            </h2>
            <p className="text-xs text-slate-500">
              Tetapkan periode tahun pelajaran aktif untuk kelas, mata pelajaran, dan materi.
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
              Tahun Ajaran
            </label>
            <input
              type="text"
              required
              maxLength={32}
              placeholder="2025/2026"
              value={yearLabel}
              onChange={(e) => setYearLabel(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Semester
            </label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value as SemesterType)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tanggal Mulai
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tanggal Selesai
            </label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-emerald-800 rounded"
              />
              <span>Aktifkan</span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900">
            Daftar Tahun Ajaran & Semester ({academicYears.length})
          </h3>
        </div>

        {academicYears.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada data tahun ajaran. Tambahkan tahun ajaran pertama melalui formulir di atas.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Tahun Ajaran</th>
                  <th className="py-3 px-4">Semester</th>
                  <th className="py-3 px-4">Periode</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {academicYears.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-mono tabular-nums font-semibold text-slate-900">
                      {item.yearLabel}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <button
                        type="button"
                        onClick={() => void handleToggleSemester(item)}
                        className="text-xs font-medium text-emerald-800 hover:underline"
                        title="Klik untuk ganti semester Ganjil/Genap"
                      >
                        Semester {item.semester}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600">
                      {item.startDate} s.d. {item.endDate}
                    </td>
                    <td className="py-3.5 px-4">
                      {item.isActive ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Aktif</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <Circle className="w-3.5 h-3.5" />
                          <span>Arsip</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right space-x-3 whitespace-nowrap">
                      {!item.isActive && (
                        <button
                          type="button"
                          onClick={() => void handleSetActive(item)}
                          className="text-xs font-semibold text-emerald-800 hover:text-emerald-900"
                        >
                          Jadikan Aktif
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        aria-label={`Hapus ${item.yearLabel}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </td>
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
