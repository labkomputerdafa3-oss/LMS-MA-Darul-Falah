import React, { useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { clampString, generateDocId, LIMITS, SCHOOL_ID } from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  LearningMaterial,
  MaterialContentType,
  Subject,
  UserProfile,
  UserRole,
} from '../types/lms';
import { formatFileSize, readFileAsDataUrl, readFileAsText } from '../utils/spreadsheet';

interface MaterialManagerProps {
  materials: LearningMaterial[];
  subjects: Subject[];
  userProfile: UserProfile;
  effectiveRole: UserRole;
}

export function MaterialManager({
  materials,
  subjects,
  userProfile,
  effectiveRole,
}: MaterialManagerProps) {
  const canUpload = effectiveRole === 'admin' || effectiveRole === 'guru';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState<MaterialContentType>('dokumen');
  const [contentBody, setContentBody] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileMimeType, setFileMimeType] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [fileDataBase64, setFileDataBase64] = useState('');

  const [filterSubjectId, setFilterSubjectId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [viewingMaterial, setViewingMaterial] = useState<LearningMaterial | null>(null);

  const effectiveSubjectId = subjectId || subjects[0]?.id || '';

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);

    if (file.size > LIMITS.MATERIAL_FILE_BYTES_MAX) {
      setFormError(
        `Ukuran berkas (${formatFileSize(file.size)}) melebihi batas unggah langsung 500 KB. Gunakan mode Tautan Eksternal untuk berkas besar.`,
      );
      e.target.value = '';
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (dataUrl.length > LIMITS.MATERIAL_BASE64_MAX) {
        setFormError('Ukuran berkas terenkode terlalu besar. Gunakan berkas <= 500 KB.');
        return;
      }

      let extractedText = '';
      if (
        file.type.startsWith('text/') ||
        /\.(txt|md|csv)$/i.test(file.name)
      ) {
        extractedText = clampString(await readFileAsText(file), LIMITS.CONTENT_BODY_MAX);
      }

      setFileName(clampString(file.name, 200));
      setFileMimeType(clampString(file.type || 'application/octet-stream', 120));
      setFileSize(file.size);
      setFileDataBase64(dataUrl);
      if (extractedText && !contentBody) {
        setContentBody(extractedText);
      }
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    } catch {
      setFormError('Gagal membaca berkas materi.');
    }
    e.target.value = '';
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const subject = subjects.find((s) => s.id === effectiveSubjectId);
    const cleanTitle = clampString(title, LIMITS.TITLE_MAX);
    if (!cleanTitle || !subject) {
      setFormError('Judul materi dan Mata Pelajaran wajib diisi.');
      return;
    }

    if (contentType === 'dokumen' && !fileDataBase64 && !contentBody.trim()) {
      setFormError('Pilih berkas untuk diunggah atau isi ringkasan materi.');
      return;
    }
    if (contentType === 'tautan' && !externalUrl.trim()) {
      setFormError('Masukkan tautan materi eksternal.');
      return;
    }

    setSaving(true);
    setFormError(null);
    const id = generateDocId('mat');

    try {
      await setDoc(doc(db, 'materials', id), {
        schoolId: SCHOOL_ID,
        title: cleanTitle,
        description: clampString(description, LIMITS.DESC_MAX),
        subjectId: subject.id,
        subjectName: subject.nama,
        classId: subject.classId,
        className: subject.className,
        academicYearId: subject.academicYearId,
        teacherUid: userProfile.uid,
        teacherName: userProfile.displayName,
        contentType,
        contentBody: clampString(contentBody, LIMITS.CONTENT_BODY_MAX),
        fileName: contentType === 'dokumen' ? fileName : '',
        fileMimeType: contentType === 'dokumen' ? fileMimeType : '',
        fileSize: contentType === 'dokumen' ? fileSize : 0,
        fileDataBase64: contentType === 'dokumen' ? fileDataBase64 : '',
        externalUrl: contentType === 'tautan' ? clampString(externalUrl, LIMITS.URL_MAX) : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setTitle('');
      setDescription('');
      setContentBody('');
      setExternalUrl('');
      setFileName('');
      setFileMimeType('');
      setFileSize(0);
      setFileDataBase64('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `materials/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'materials', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `materials/${id}`);
    }
  };

  const scopedMaterials =
    effectiveRole === 'siswa' && userProfile.classId
      ? materials.filter((m) => m.classId === userProfile.classId)
      : materials;

  const filtered = scopedMaterials.filter((m) => {
    const matchSubject = filterSubjectId === 'all' || m.subjectId === filterSubjectId;
    const matchSearch =
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teacherName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSubject && matchSearch;
  });

  return (
    <div className="space-y-6">
      {canUpload && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <FileText className="w-5 h-5 text-emerald-800 shrink-0" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Unggah Materi Pelajaran
              </h2>
              <p className="text-xs text-slate-500">
                Unggah berkas dokumen (PDF, DOCX, PPTX, TXT, Gambar hingga 500 KB), materi teks, atau tautan sumber belajar.
              </p>
            </div>
          </div>

          {formError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {formError}
            </div>
          )}

          <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mata Pelajaran & Kelas
                </label>
                <select
                  value={effectiveSubjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                >
                  {subjects.length === 0 && <option value="">Belum ada mata pelajaran</option>}
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} — {s.className}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Judul Materi
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Modul Bab 1 Hukum Tajwid"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Format Materi
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'dokumen', label: 'Berkas' },
                      { id: 'teks', label: 'Teks' },
                      { id: 'tautan', label: 'Tautan' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setContentType(mode.id)}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        contentType === mode.id
                          ? 'bg-white text-emerald-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Deskripsi Singkat
              </label>
              <input
                type="text"
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tujuan pembelajaran dan arahan belajar siswa..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            {contentType === 'dokumen' && (
              <div className="border border-dashed border-slate-300 rounded-xl p-4 bg-[#F8FAF9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {fileName ? fileName : 'Belum ada berkas dipilih'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {fileName
                      ? `${formatFileSize(fileSize)} · Siap diunggah`
                      : 'Mendukung PDF, DOCX, PPTX, TXT, MD, atau Gambar (maks. 500 KB)'}
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.png,.jpg,.jpeg"
                  onChange={(e) => void handleFileSelect(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-800 rounded-lg shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pilih Berkas Materi</span>
                </button>
              </div>
            )}

            {contentType === 'tautan' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  URL Materi (Google Drive, YouTube, atau Dokumen Online)
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    required
                    maxLength={1000}
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {contentType === 'teks' ? 'Isi Materi Pelajaran' : 'Catatan Tambahan untuk Siswa (Opsional)'}
              </label>
              <textarea
                rows={contentType === 'teks' ? 5 : 2}
                maxLength={40000}
                value={contentBody}
                onChange={(e) => setContentBody(e.target.value)}
                placeholder="Tuliskan pokok bahasan, contoh soal, atau instruksi belajar..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving || subjects.length === 0}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? 'Mengunggah...' : 'Terbitkan Materi'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            Pustaka Materi Pelajaran ({filtered.length})
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={filterSubjectId}
              onChange={(e) => setFilterSubjectId(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Semua Mata Pelajaran</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama} ({s.className})
                </option>
              ))}
            </select>
            <div className="relative w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul materi..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada materi pelajaran tersedia.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((mat) => {
              const canDelete =
                effectiveRole === 'admin' ||
                (effectiveRole === 'guru' && mat.teacherUid === userProfile.uid);
              return (
                <div
                  key={mat.id}
                  className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-slate-500">
                      {mat.subjectName} · {mat.className} · {mat.teacherName}
                    </p>
                    <h4 className="font-display text-base font-bold text-slate-900">
                      {mat.title}
                    </h4>
                    {mat.description && (
                      <p className="text-sm text-slate-600 line-clamp-2">{mat.description}</p>
                    )}
                    <p className="text-xs text-slate-500 font-mono">
                      {mat.contentType === 'dokumen' && mat.fileName
                        ? `Berkas: ${mat.fileName} (${formatFileSize(mat.fileSize)})`
                        : mat.contentType === 'tautan'
                          ? `Tautan eksternal`
                          : `Materi bacaan teks`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewingMaterial(mat)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Buka Materi</span>
                    </button>

                    {mat.fileDataBase64 && (
                      <a
                        href={mat.fileDataBase64}
                        download={mat.fileName || 'materi'}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh</span>
                      </a>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(mat.id)}
                        aria-label={`Hapus ${mat.title}`}
                        className="p-2 text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {viewingMaterial && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-slate-500">
                  {viewingMaterial.subjectName} · {viewingMaterial.className} · {viewingMaterial.teacherName}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                  {viewingMaterial.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingMaterial(null)}
                aria-label="Tutup materi"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm text-slate-700">
              {viewingMaterial.description && (
                <p className="text-slate-600">{viewingMaterial.description}</p>
              )}

              {viewingMaterial.contentBody && (
                <div className="bg-[#F8FAF9] border border-slate-200 rounded-xl p-5 whitespace-pre-wrap leading-relaxed text-slate-800">
                  {viewingMaterial.contentBody}
                </div>
              )}

              {viewingMaterial.externalUrl && (
                <div className="border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-700">Tautan Materi Eksternal</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{viewingMaterial.externalUrl}</p>
                  </div>
                  <a
                    href={viewingMaterial.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-800 text-white text-xs font-semibold rounded-lg hover:bg-emerald-900 shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka Tautan</span>
                  </a>
                </div>
              )}

              {viewingMaterial.fileDataBase64 && (
                <div className="space-y-3">
                  {viewingMaterial.fileMimeType.startsWith('image/') && (
                    <img
                      src={viewingMaterial.fileDataBase64}
                      alt={viewingMaterial.fileName}
                      className="max-h-96 rounded-lg border border-slate-200 object-contain"
                    />
                  )}
                  {viewingMaterial.fileMimeType === 'application/pdf' && (
                    <iframe
                      src={viewingMaterial.fileDataBase64}
                      title={viewingMaterial.fileName}
                      className="w-full h-96 rounded-lg border border-slate-200"
                    />
                  )}
                  <div className="flex items-center justify-between border border-slate-200 rounded-xl p-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {viewingMaterial.fileName}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {formatFileSize(viewingMaterial.fileSize)}
                      </p>
                    </div>
                    <a
                      href={viewingMaterial.fileDataBase64}
                      download={viewingMaterial.fileName || 'materi'}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold rounded-lg shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh Berkas</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
