import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Plus, Search, Trash2, Upload, Users } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { clampString, generateDocId, LIMITS, SCHOOL_ID } from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Teacher, TeacherContact, TeacherStatus, UserRole } from '../types/lms';
import {
  downloadTeacherTemplate,
  ParsedTeacherRow,
  parseTeacherSpreadsheet,
} from '../utils/spreadsheet';

interface TeacherManagerProps {
  teachers: Teacher[];
  teacherContacts: TeacherContact[];
  effectiveRole: UserRole;
}

export function TeacherManager({
  teachers,
  teacherContacts,
  effectiveRole,
}: TeacherManagerProps) {
  const canEdit = effectiveRole === 'admin';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nip, setNip] = useState('');
  const [nama, setNama] = useState('');
  const [mataPelajaranUtama, setMataPelajaranUtama] = useState('');
  const [email, setEmail] = useState('');
  const [noHp, setNoHp] = useState('');
  const [status, setStatus] = useState<TeacherStatus>('Aktif');
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);

  const [previewRows, setPreviewRows] = useState<ParsedTeacherRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const contactByTeacherId = new Map(teacherContacts.map((c) => [c.teacherId, c]));

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNip = clampString(nip, LIMITS.NIP_NISN_MAX);
    const cleanNama = clampString(nama, LIMITS.NAME_MAX);
    const cleanMapel = clampString(mataPelajaranUtama, LIMITS.NAME_MAX);
    const cleanEmail = clampString(email, LIMITS.EMAIL_MAX).toLowerCase();
    const cleanHp = clampString(noHp, LIMITS.PHONE_MAX);

    if (!cleanNip || !cleanNama || !cleanMapel) return;

    setSaving(true);
    const id = generateDocId('guru');
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'teachers', id), {
      schoolId: SCHOOL_ID,
      nip: cleanNip,
      nama: cleanNama,
      mataPelajaranUtama: cleanMapel,
      status,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'teacherContacts', id), {
      schoolId: SCHOOL_ID,
      teacherId: id,
      email: cleanEmail,
      noHp: cleanHp,
      createdAt: now,
      updatedAt: now,
    });

    if (cleanEmail) {
      batch.set(doc(db, 'roleInvites', id), {
        schoolId: SCHOOL_ID,
        email: cleanEmail,
        role: 'guru',
        recordId: id,
        nama: cleanNama,
        classId: '',
        className: '',
        createdAt: now,
        updatedAt: now,
      });
    }

    try {
      await batch.commit();
      setNip('');
      setNama('');
      setMataPelajaranUtama('');
      setEmail('');
      setNoHp('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teachers/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadNotice(null);
    try {
      const rows = await parseTeacherSpreadsheet(file);
      setPreviewRows(rows);
      if (rows.length === 0) {
        setUploadNotice('Berkas tidak memiliki baris data yang terbaca.');
      }
    } catch {
      setUploadNotice('Gagal membaca berkas. Pastikan format .xlsx, .xls, atau .csv valid.');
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
          const id = generateDocId('guru');
          batch.set(doc(db, 'teachers', id), {
            schoolId: SCHOOL_ID,
            nip: row.nip,
            nama: row.nama,
            mataPelajaranUtama: row.mataPelajaranUtama,
            status: row.status,
            createdAt: now,
            updatedAt: now,
          });
          batch.set(doc(db, 'teacherContacts', id), {
            schoolId: SCHOOL_ID,
            teacherId: id,
            email: row.email,
            noHp: row.noHp,
            createdAt: now,
            updatedAt: now,
          });
          if (row.email) {
            batch.set(doc(db, 'roleInvites', id), {
              schoolId: SCHOOL_ID,
              email: row.email,
              role: 'guru',
              recordId: id,
              nama: row.nama,
              classId: '',
              className: '',
              createdAt: now,
              updatedAt: now,
            });
          }
        }
        await batch.commit();
      }
      setUploadNotice(`Berhasil mengimpor ${validRows.length} data guru.`);
      setPreviewRows([]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'teachers/import');
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'teachers', id));
      await deleteDoc(doc(db, 'teacherContacts', id)).catch(() => undefined);
      await deleteDoc(doc(db, 'roleInvites', id)).catch(() => undefined);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `teachers/${id}`);
    }
  };

  const filtered = teachers.filter(
    (t) =>
      t.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.nip.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.mataPelajaranUtama.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {canEdit && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <Users className="w-5 h-5 text-emerald-800 shrink-0" />
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Tambah Data Guru
                </h2>
                <p className="text-xs text-slate-500">
                  Email guru yang didaftarkan otomatis mendapat hak akses peran Guru saat masuk dengan Google.
                </p>
              </div>
            </div>

            <form onSubmit={(e) => void handleAddTeacher(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">NIP / NUPTK</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder="198504122010011008"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Lengkap & Gelar</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="H. Ahmad Fauzi, M.Pd.I"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Bidang Studi Utama</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={mataPelajaranUtama}
                  onChange={(e) => setMataPelajaranUtama(e.target.value)}
                  placeholder="Al-Qur'an Hadits"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Google Guru</label>
                <input
                  type="email"
                  maxLength={200}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guru@madarulfalah.sch.id"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">No. HP / WhatsApp</label>
                <input
                  type="text"
                  maxLength={32}
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  placeholder="081234567890"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TeacherStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={saving}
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
                    Unggah Massal Data Guru
                  </h3>
                  <p className="text-xs text-slate-500">Format didukung: Excel (.xlsx, .xls) atau CSV</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                Kolom yang dibaca: <span className="font-mono text-slate-800">NIP, Nama, Mata Pelajaran, Email, No HP, Status</span>. Unduh templat agar struktur kolom langsung sesuai.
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
                <span>Pilih Berkas Excel / CSV Guru</span>
              </button>
              <button
                type="button"
                onClick={downloadTeacherTemplate}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Templat Excel Guru</span>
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
                Pratinjau Impor Data Guru ({previewRows.filter((r) => r.valid).length} valid dari {previewRows.length} baris)
              </h3>
              <p className="text-xs text-slate-500">Periksa data di bawah sebelum disimpan ke Firestore.</p>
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
                  <th className="py-2.5 px-3">NIP</th>
                  <th className="py-2.5 px-3">Nama</th>
                  <th className="py-2.5 px-3">Mata Pelajaran</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className={row.valid ? '' : 'bg-red-50/50'}>
                    <td className="py-2 px-3 font-mono">{row.nip || '-'}</td>
                    <td className="py-2 px-3 font-medium">{row.nama || '-'}</td>
                    <td className="py-2 px-3">{row.mataPelajaranUtama}</td>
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
            Direktori Dewan Guru ({filtered.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, NIP, mapel..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada data guru yang sesuai dengan pencarian.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">NIP</th>
                  <th className="py-3 px-4">Nama Guru</th>
                  <th className="py-3 px-4">Bidang Studi</th>
                  {canEdit && <th className="py-3 px-4">Kontak Terdaftar</th>}
                  <th className="py-3 px-4">Status</th>
                  {canEdit && <th className="py-3 px-6 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((t) => {
                  const contact = contactByTeacherId.get(t.id);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-mono tabular-nums text-xs text-slate-700">
                        {t.nip}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{t.nama}</td>
                      <td className="py-3.5 px-4 text-slate-700">{t.mataPelajaranUtama}</td>
                      {canEdit && (
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {contact?.email || '-'}
                          {contact?.noHp ? ` · ${contact.noHp}` : ''}
                        </td>
                      )}
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span className={t.status === 'Aktif' ? 'text-emerald-700' : 'text-slate-500'}>
                          {t.status}
                        </span>
                      </td>
                      {canEdit && (
                        <td className="py-3.5 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDelete(t.id)}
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
