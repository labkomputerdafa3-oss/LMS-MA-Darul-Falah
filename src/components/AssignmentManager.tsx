import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Plus,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { clampString, generateDocId, LIMITS, SCHOOL_ID } from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Assignment,
  AssignmentStatus,
  Subject,
  Submission,
  UserProfile,
  UserRole,
} from '../types/lms';
import { readFileAsDataUrl } from '../utils/spreadsheet';

interface AssignmentManagerProps {
  assignments: Assignment[];
  submissions: Submission[];
  subjects: Subject[];
  userProfile: UserProfile;
  effectiveRole: UserRole;
}

export function AssignmentManager({
  assignments,
  submissions,
  subjects,
  userProfile,
  effectiveRole,
}: AssignmentManagerProps) {
  const canManage = effectiveRole === 'admin' || effectiveRole === 'guru';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-15');
  const [maxScore, setMaxScore] = useState(100);
  const [saving, setSaving] = useState(false);

  const [activeAssignment, setActiveAssignment] = useState<Assignment | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [subFileName, setSubFileName] = useState('');
  const [subFileBase64, setSubFileBase64] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [gradingAssignment, setGradingAssignment] = useState<Assignment | null>(null);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: number; feedback: string }>>({});
  const [savingGradeId, setSavingGradeId] = useState<string | null>(null);

  const effectiveSubjectId = subjectId || subjects[0]?.id || '';

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    const subject = subjects.find((s) => s.id === effectiveSubjectId);
    const cleanTitle = clampString(title, LIMITS.TITLE_MAX);
    const cleanInstructions = clampString(instructions, LIMITS.INSTRUCTIONS_MAX);
    if (!cleanTitle || !cleanInstructions || !subject) return;

    setSaving(true);
    const id = generateDocId('tgs');
    try {
      await setDoc(doc(db, 'assignments', id), {
        schoolId: SCHOOL_ID,
        title: cleanTitle,
        instructions: cleanInstructions,
        subjectId: subject.id,
        subjectName: subject.nama,
        classId: subject.classId,
        className: subject.className,
        academicYearId: subject.academicYearId,
        teacherUid: userProfile.uid,
        teacherName: userProfile.displayName,
        dueDate: clampString(dueDate, 40) || '2026-12-31',
        maxScore: Math.min(100, Math.max(1, Number(maxScore) || 100)),
        status: 'Aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setInstructions('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `assignments/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (task: Assignment) => {
    const nextStatus: AssignmentStatus = task.status === 'Aktif' ? 'Ditutup' : 'Aktif';
    try {
      await updateDoc(doc(db, 'assignments', task.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `assignments/${task.id}`);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'assignments', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `assignments/${id}`);
    }
  };

  const openSubmitModal = (task: Assignment) => {
    const existing = submissions.find(
      (s) => s.assignmentId === task.id && s.studentUid === userProfile.uid,
    );
    setActiveAssignment(task);
    setAnswerText(existing?.answerText || '');
    setSubFileName(existing?.fileName || '');
    setSubFileBase64(existing?.fileDataBase64 || '');
    setSubmitError(null);
  };

  const handleAttachmentChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitError(null);
    if (file.size > LIMITS.SUBMISSION_FILE_BYTES_MAX) {
      setSubmitError('Ukuran lampiran maksimal 400 KB.');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (dataUrl.length > LIMITS.SUBMISSION_BASE64_MAX) {
        setSubmitError('Lampiran melebihi batas penyimpanan.');
        return;
      }
      setSubFileName(clampString(file.name, 200));
      setSubFileBase64(dataUrl);
    } catch {
      setSubmitError('Gagal membaca berkas lampiran.');
    }
    e.target.value = '';
  };

  const handleSubmitWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignment) return;
    const cleanAnswer = clampString(answerText, LIMITS.ANSWER_MAX);
    if (!cleanAnswer && !subFileBase64) {
      setSubmitError('Tulis jawaban atau lampirkan berkas tugas terlebih dahulu.');
      return;
    }

    const existing = submissions.find(
      (s) => s.assignmentId === activeAssignment.id && s.studentUid === userProfile.uid,
    );

    setSubmitting(true);
    setSubmitError(null);
    try {
      if (existing) {
        await updateDoc(doc(db, 'submissions', existing.id), {
          answerText: cleanAnswer,
          fileName: subFileName,
          fileDataBase64: subFileBase64,
          updatedAt: serverTimestamp(),
        });
      } else {
        const id = generateDocId('sub');
        await setDoc(doc(db, 'submissions', id), {
          schoolId: SCHOOL_ID,
          assignmentId: activeAssignment.id,
          assignmentTitle: activeAssignment.title,
          subjectId: activeAssignment.subjectId,
          classId: activeAssignment.classId,
          teacherUid: activeAssignment.teacherUid,
          studentUid: userProfile.uid,
          studentName: userProfile.displayName,
          answerText: cleanAnswer,
          fileName: subFileName,
          fileDataBase64: subFileBase64,
          status: 'Dikumpulkan',
          score: 0,
          feedback: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setActiveAssignment(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'submissions');
    } finally {
      setSubmitting(false);
    }
  };

  const openGradingModal = (task: Assignment) => {
    const taskSubs = submissions.filter((s) => s.assignmentId === task.id);
    const initialDrafts: Record<string, { score: number; feedback: string }> = {};
    for (const sub of taskSubs) {
      initialDrafts[sub.id] = { score: sub.score, feedback: sub.feedback };
    }
    setGradeDrafts(initialDrafts);
    setGradingAssignment(task);
  };

  const handleSaveGrade = async (sub: Submission) => {
    const draft = gradeDrafts[sub.id] || { score: sub.score, feedback: sub.feedback };
    setSavingGradeId(sub.id);
    try {
      await updateDoc(doc(db, 'submissions', sub.id), {
        status: 'Dinilai',
        score: Math.min(100, Math.max(0, Number(draft.score) || 0)),
        feedback: clampString(draft.feedback, LIMITS.FEEDBACK_MAX),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `submissions/${sub.id}`);
    } finally {
      setSavingGradeId(null);
    }
  };

  const scopedAssignments =
    effectiveRole === 'siswa' && userProfile.classId
      ? assignments.filter((a) => a.classId === userProfile.classId)
      : assignments;

  return (
    <div className="space-y-6">
      {canManage && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <ClipboardList className="w-5 h-5 text-emerald-800 shrink-0" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Buat Tugas Baru
              </h2>
              <p className="text-xs text-slate-500">
                Terbitkan tugas untuk dikerjakan siswa dan dinilai langsung melalui portal.
              </p>
            </div>
          </div>

          <form onSubmit={(e) => void handleCreateAssignment(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mata Pelajaran
                </label>
                <select
                  value={effectiveSubjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                >
                  {subjects.length === 0 && <option value="">Belum ada mapel</option>}
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} — {s.className}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Judul Tugas
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Latihan Soal Bab 1"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Batas Pengumpulan
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Skor Maksimal
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={maxScore}
                  onChange={(e) => setMaxScore(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Instruksi Tugas
              </label>
              <textarea
                rows={3}
                required
                maxLength={8000}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Tuliskan soal atau langkah pengerjaan tugas dengan jelas..."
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
                <span>{saving ? 'Menyimpan...' : 'Terbitkan Tugas'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-bold text-slate-900">
            Daftar Tugas Pembelajaran ({scopedAssignments.length})
          </h3>
        </div>

        {scopedAssignments.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada tugas yang diterbitkan.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {scopedAssignments.map((task) => {
              const mySubmission = submissions.find(
                (s) => s.assignmentId === task.id && s.studentUid === userProfile.uid,
              );
              const taskSubmissions = submissions.filter((s) => s.assignmentId === task.id);
              const canEditTask =
                effectiveRole === 'admin' ||
                (effectiveRole === 'guru' && task.teacherUid === userProfile.uid);

              return (
                <div
                  key={task.id}
                  className="p-5 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{task.subjectName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.className}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.teacherName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Batas: {task.dueDate}</span>
                    </div>
                    <h4 className="font-display text-base font-bold text-slate-900">
                      {task.title}
                    </h4>
                    <p className="text-sm text-slate-600 line-clamp-2">{task.instructions}</p>

                    {mySubmission && effectiveRole === 'siswa' && (
                      <div className="pt-1 flex items-center gap-3 text-xs">
                        {mySubmission.status === 'Dinilai' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="font-mono tabular-nums">
                              Dinilai: {mySubmission.score}/{task.maxScore}
                            </span>
                            {mySubmission.feedback ? ` · "${mySubmission.feedback}"` : ''}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Sudah Dikumpulkan (Menunggu Penilaian)</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {effectiveRole === 'siswa' && (
                      <button
                        type="button"
                        disabled={
                          task.status === 'Ditutup' || mySubmission?.status === 'Dinilai'
                        }
                        onClick={() => openSubmitModal(task)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {mySubmission
                            ? mySubmission.status === 'Dinilai'
                              ? 'Sudah Dinilai'
                              : 'Perbarui Jawaban'
                            : 'Kumpulkan Tugas'}
                        </span>
                      </button>
                    )}

                    {canManage && (
                      <button
                        type="button"
                        onClick={() => openGradingModal(task)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span className="font-mono tabular-nums">
                          Nilai ({taskSubmissions.length})
                        </span>
                      </button>
                    )}

                    {canEditTask && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(task)}
                          className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg whitespace-nowrap"
                        >
                          {task.status === 'Aktif' ? 'Tutup Tugas' : 'Aktifkan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteAssignment(task.id)}
                          aria-label={`Hapus ${task.title}`}
                          className="p-2 text-red-700 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {activeAssignment && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500">
                  {activeAssignment.subjectName} · {activeAssignment.className}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                  {activeAssignment.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveAssignment(null)}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-700 bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5 whitespace-pre-wrap">
              {activeAssignment.instructions}
            </p>

            {submitError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {submitError}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmitWork(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Jawaban Tugas
                </label>
                <textarea
                  rows={5}
                  maxLength={15000}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Tuliskan jawaban lengkap Anda di sini..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div className="flex items-center justify-between gap-3 border border-dashed border-slate-300 rounded-lg p-3">
                <span className="text-xs text-slate-600 truncate">
                  {subFileName || 'Lampirkan berkas pendukung (opsional, maks. 400 KB)'}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                  onChange={(e) => void handleAttachmentChange(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 text-xs font-semibold text-slate-700 rounded-lg shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pilih Berkas</span>
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveAssignment(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                >
                  {submitting ? 'Mengirim...' : 'Kirim Jawaban'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {gradingAssignment && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  Penilaian Tugas · {gradingAssignment.subjectName} ({gradingAssignment.className})
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {gradingAssignment.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGradingAssignment(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {submissions.filter((s) => s.assignmentId === gradingAssignment.id).length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  Belum ada siswa yang mengumpulkan jawaban untuk tugas ini.
                </p>
              ) : (
                submissions
                  .filter((s) => s.assignmentId === gradingAssignment.id)
                  .map((sub) => {
                    const draft = gradeDrafts[sub.id] || {
                      score: sub.score,
                      feedback: sub.feedback,
                    };
                    return (
                      <div key={sub.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-slate-900">{sub.studentName}</p>
                            <p className="text-xs text-slate-500">Status: {sub.status}</p>
                          </div>
                          {sub.fileDataBase64 && (
                            <a
                              href={sub.fileDataBase64}
                              download={sub.fileName || 'jawaban'}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 rounded-lg"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{sub.fileName || 'Unduh Lampiran'}</span>
                            </a>
                          )}
                        </div>

                        {sub.answerText && (
                          <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3 text-sm text-slate-700 whitespace-pre-wrap">
                            {sub.answerText}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-1">
                          <div className="sm:col-span-3">
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Nilai (0–{gradingAssignment.maxScore})
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={gradingAssignment.maxScore}
                              value={draft.score}
                              onChange={(e) =>
                                setGradeDrafts((prev) => ({
                                  ...prev,
                                  [sub.id]: { ...draft, score: Number(e.target.value) },
                                }))
                              }
                              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div className="sm:col-span-6">
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Catatan / Umpan Balik Guru
                            </label>
                            <input
                              type="text"
                              maxLength={2000}
                              value={draft.feedback}
                              onChange={(e) =>
                                setGradeDrafts((prev) => ({
                                  ...prev,
                                  [sub.id]: { ...draft, feedback: e.target.value },
                                }))
                              }
                              placeholder="Bagus, pertahankan ketelitian..."
                              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <button
                              type="button"
                              disabled={savingGradeId === sub.id}
                              onClick={() => void handleSaveGrade(sub)}
                              className="w-full py-2 px-3 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                            >
                              {savingGradeId === sub.id ? 'Menyimpan...' : 'Simpan Nilai'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
