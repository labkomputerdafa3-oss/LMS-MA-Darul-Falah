import React, { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  GraduationCap,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { clampString, generateDocId, LIMITS, SCHOOL_ID } from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  SchoolClass,
  Student,
  StudentContact,
  StudentStatus,
  UserRole,
} from '../types/lms';
import {
  downloadStudentTemplate,
  ParsedStudentRow,
  parseStudentSpreadsheet,
} from '../utils/spreadsheet';

interface StudentManagerProps {
  students: Student[];
  studentContacts: StudentContact[];
  classes: SchoolClass[];
  effectiveRole: UserRole;
}

export function StudentManager({
  students,
  studentContacts,
  classes,
  effectiveRole,
}: StudentManagerProps) {
  const canEdit = effectiveRole === 'admin';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nisn, setNisn] = useState('');
  const [nama, setNama] = useState('');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [jenisKelamin, setJenisKelamin] = useState<'L' | 'P'>('L');
  const [tahunMasuk, setTahunMasuk] = useState(String(new Date().getFullYear()));
  const [email, setEmail] = useState('');
  const [noHp, setNoHp] = useState('');
  const [status, setStatus] = useState<StudentStatus>('Aktif');
  const [saving, setSaving] = useState(false);

  const [filterClassId, setFilterClassId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewRows, setPreviewRows] = useState<ParsedStudentRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const contactByStudentId = new Map(studentContacts.map((c) => [c.studentId, c]));
  const effectiveClassId = classId || classes[0]?.id || '';

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const matchedClass = classes.find((c) => c.id === effectiveClassId);
    const cleanNisn = clampString(nisn, LIMITS.NIP_NISN_MAX);
    const cleanNama = clampString(nama, LIMITS.NAME_MAX);
    const cleanEmail = clampString(email, LIMITS.EMAIL_MAX).toLowerCase();
    const cleanHp = clampString(noHp, LIMITS.PHONE_MAX);

    if (!cleanNisn || !cleanNama || !matchedClass) {
      setUploadNotice('Pastikan NISN, Nama, dan Kelas sudah dipilih.');
      return;
    }

    setSaving(true);
    const id = generateDocId('siswa');
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'students', id), {
      schoolId: SCHOOL_ID,
      nisn: cleanNisn,
      nama: cleanNama,
      classId: matchedClass.id,
      className: matchedClass.name,
      jenisKelamin,
      tahunMasuk: clampString(tahunMasuk, 10) || String(new Date().getFullYear()),
      status,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'studentContacts', id), {
      schoolId: SCHOOL_ID,
      studentId: id,
      email: cleanEmail,
      noHp: cleanHp,
      createdAt: now,
      updatedAt: now,
    });

    if (cleanEmail) {
      batch.set(doc(db, 'roleInvites', id), {
        schoolId: SCHOOL_ID,
        email: cleanEmail,
        role: 'siswa',
        recordId: id,
        nama: cleanNama,
        classId: matchedClass.id,
        className: matchedClass.name,
        createdAt: now,
        updatedAt: now,
      });
    }

    try {
      await batch.commit();
      setNisn('');
      setNama('');
      setEmail('');
      setNoHp('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `students/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadNotice(null);
    if (classes.length === 0) {
      setUploadNotice('Tambahkan minimal 1 Kelas terlebih dahulu sebelum mengimpor data siswa.');
      e.target.value = '';
      return;
    }
    try {
      const rows = await parseStudentSpreadsheet(file, classes);
      setPreviewRows(rows);
      if (rows.length === 0) {
        setUploadNotice('Berkas tidak memiliki baris data siswa.');
      }
    } catch {
      setUploadNotice('Gagal membaca berkas Excel/CSV siswa.');
    }
    e.target.value = '';
  };

  const handleConfirmImport = async () => {
    const validRows = previewRows.filter((r) => r.valid);
    if (validRows.length === 0) return;

    setImporting(true);
    try {
      const chunkSize = 100;
      for (let i = 0; i < validRows.length; i += chunkSize) {
        const slice = validRows.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        const now = serverTimestamp();

        for (const row of slice) {
          const id = generateDocId('siswa');
          batch.set(doc(db, 'students', id), {
            schoolId: SCHOOL_ID,
            nisn: row.nisn,
            nama: row.nama,
            classId: row.classId,
            className: row.className,
            jenisKelamin: row.jenisKelamin,
            tahunMasuk: row.tahunMasuk,
            status: row.status,
            createdAt: now,
            updatedAt: now,
          });
          batch.set(doc(db, 'studentContacts', id), {
            schoolId: SCHOOL_ID,
            studentId: id,
            email: row.email,
            noHp: row.noHp,
            createdAt: now,
            updatedAt: now,
          });
          if (row.email) {
            batch.set(doc(db, 'roleInvites', id), {
              schoolId: SCHOOL_ID,
              email: row.email,
              role: 'siswa',
              recordId: id,
              nama: row.nama,
              classId: row.classId,
              className: row.className,
              createdAt: now,
              updatedAt: now,
            });
          }
        }
        await batch.commit();
      }
      setUploadNotice(`Berhasil mengimpor ${validRows.length} data siswa.`);
      setPreviewRows([]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'students/import');
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'students', id));
      await deleteDoc(doc(db, 'studentContacts', id)).catch(() => undefined);
      await deleteDoc(doc(db, 'roleInvites', id)).catch(() => undefined);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `students/${id}`);
    }
  };

  const filtered = students.filter((s) => {
    const matchClass = filterClassId === 'all' || s.classId === filterClassId;
    const matchSearch =
      s.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.nisn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.className.toLowerCase().includes(searchQuery.toLowerCase());
    return matchClass && matchSearch;
  });

  return (
    <div className="space-y-6">
      {canEdit && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <GraduationCap className="w-5 h-5 text-emerald-800 shrink-0" />
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Tambah Data Siswa
                </h2>
                <p className="text-xs text-slate-500">
                  Siswa yang didaftarkan dengan email Google otomatis terhubung ke kelasnya saat login.
                </p>
              </div>
            </div>

            <form onSubmit={(e) => void handleAddStudent(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">NISN / NIS</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="0084129011"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Muhammad Rayhan Pratama"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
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
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">L / P</label>
                  <select
                    value={jenisKelamin}
                    onChange={(e) => setJenisKelamin(e.target.value as 'L' | 'P')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tahun Masuk</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={tahunMasuk}
                    onChange={(e) => setTahunMasuk(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Google Siswa</label>
                <input
                  type="email"
                  maxLength={200}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="siswa@madarulfalah.sch.id"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StudentStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Lulus">Lulus</option>
                    <option value="Pindah">Pindah</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={saving || classes.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <FileSpreadsheet className="w-5 h-5 text-emerald-800 shrink-0" />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Unggah Massal Data Siswa
                  </h3>
                  <p className="text-xs text-slate-500">Format didukung: Excel (.xlsx, .xls) atau CSV</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                Kolom yang dibaca: <span className="font-mono text-slate-800">NISN, Nama, Kelas, Jenis Kelamin, Tahun Masuk, Email, No HP, Status</span>. Nama kelas dicocokkan otomatis dengan daftar Kelas.
              </p>

              {uploadNotice && (
                <div className="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800">
                  {uploadNotice}
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>Pilih Berkas Excel / CSV Siswa</span>
              </button>
              <button
                type="button"
                onClick={() => downloadStudentTemplate(classes[0]?.name || 'X-A')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Templat Excel Siswa</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {canEdit && previewRows.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Pratinjau Impor Data Siswa ({previewRows.filter((r) => r.valid).length} valid dari {previewRows.length} baris)
              </h3>
              <p className="text-xs text-slate-500">Baris yang belum cocok dengan nama kelas yang ada ditandai merah.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewRows([])}
                className="px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importing || previewRows.filter((r) => r.valid).length === 0}
                onClick={() => void handleConfirmImport()}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg disabled:opacity-60"
              >
                {importing ? 'Mengimpor...' : 'Impor Baris Valid'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-64 border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-3">NISN</th>
                  <th className="py-2.5 px-3">Nama</th>
                  <th className="py-2.5 px-3">Kelas</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className={row.valid ? '' : 'bg-red-50/50'}>
                    <td className="py-2 px-3 font-mono">{row.nisn || '-'}</td>
                    <td className="py-2 px-3 font-medium">{row.nama || '-'}</td>
                    <td className="py-2 px-3">{row.className || '-'}</td>
                    <td className="py-2 px-3">{row.email || '-'}</td>
                    <td className="py-2 px-3">
                      {row.valid ? (
                        <span className="text-emerald-700 font-semibold">Siap Impor</span>
                      ) : (
                        <span className="text-red-700 font-semibold">{row.error}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            Data Siswa ({filtered.length})
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={filterClassId}
              onChange={(e) => setFilterClassId(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="relative w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau NISN..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada data siswa yang cocok dengan filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">NISN</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">JK / Angkatan</th>
                  {canEdit && <th className="py-3 px-4">Kontak</th>}
                  <th className="py-3 px-4">Status</th>
                  {canEdit && <th className="py-3 px-6 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((s) => {
                  const contact = contactByStudentId.get(s.id);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-mono tabular-nums text-xs text-slate-700">
                        {s.nisn}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{s.nama}</td>
                      <td className="py-3.5 px-4 text-slate-700">{s.className}</td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600">
                        {s.jenisKelamin} · {s.tahunMasuk}
                      </td>
                      {canEdit && (
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {contact?.email || '-'}
                        </td>
                      )}
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span className={s.status === 'Aktif' ? 'text-emerald-700' : 'text-slate-500'}>
                          {s.status}
                        </span>
                      </td>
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
