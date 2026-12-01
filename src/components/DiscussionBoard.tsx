import React, { useState } from 'react';
import { CheckCircle2, MessageSquare, Send, Trash2 } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { clampString, generateDocId, LIMITS, SCHOOL_ID } from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DiscussionMessage,
  DiscussionTopicType,
  Subject,
  UserProfile,
  UserRole,
} from '../types/lms';

interface DiscussionBoardProps {
  discussions: DiscussionMessage[];
  subjects: Subject[];
  userProfile: UserProfile;
  effectiveRole: UserRole;
}

export function DiscussionBoard({
  discussions,
  subjects,
  userProfile,
  effectiveRole,
}: DiscussionBoardProps) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [topicType, setTopicType] = useState<DiscussionTopicType>('diskusi');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [filterSubjectId, setFilterSubjectId] = useState('all');
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({});
  const [posting, setPosting] = useState(false);

  const effectiveSubjectId = subjectId || subjects[0]?.id || '';
  const canModerate = effectiveRole === 'admin' || effectiveRole === 'guru';

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const subject = subjects.find((s) => s.id === effectiveSubjectId);
    const cleanTitle = clampString(title, LIMITS.TITLE_MAX);
    const cleanMsg = clampString(message, LIMITS.MESSAGE_MAX);
    if (!cleanTitle || !cleanMsg || !subject) return;

    setPosting(true);
    const id = generateDocId('disk');
    try {
      await setDoc(doc(db, 'discussions', id), {
        schoolId: SCHOOL_ID,
        subjectId: subject.id,
        subjectName: subject.nama,
        classId: subject.classId,
        className: subject.className,
        authorUid: userProfile.uid,
        authorName: userProfile.displayName,
        authorRole: userProfile.role,
        topicType,
        title: cleanTitle,
        message: cleanMsg,
        parentId: '',
        isResolved: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setMessage('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `discussions/${id}`);
    } finally {
      setPosting(false);
    }
  };

  const handleSendReply = async (parent: DiscussionMessage) => {
    const raw = replyTexts[parent.id] || '';
    const cleanMsg = clampString(raw, LIMITS.MESSAGE_MAX);
    if (!cleanMsg) return;

    const id = generateDocId('rep');
    try {
      await setDoc(doc(db, 'discussions', id), {
        schoolId: SCHOOL_ID,
        subjectId: parent.subjectId,
        subjectName: parent.subjectName,
        classId: parent.classId,
        className: parent.className,
        authorUid: userProfile.uid,
        authorName: userProfile.displayName,
        authorRole: userProfile.role,
        topicType: 'diskusi',
        title: `Balasan: ${parent.title}`.slice(0, LIMITS.TITLE_MAX),
        message: cleanMsg,
        parentId: parent.id,
        isResolved: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReplyTexts((prev) => ({ ...prev, [parent.id]: '' }));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `discussions/${id}`);
    }
  };

  const handleToggleResolved = async (topic: DiscussionMessage) => {
    try {
      await updateDoc(doc(db, 'discussions', topic.id), {
        isResolved: !topic.isResolved,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `discussions/${topic.id}`);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'discussions', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `discussions/${id}`);
    }
  };

  const rootTopics = discussions.filter((d) => {
    if (d.parentId) return false;
    if (effectiveRole === 'siswa' && userProfile.classId && d.classId !== userProfile.classId) {
      return false;
    }
    if (filterSubjectId !== 'all' && d.subjectId !== filterSubjectId) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <MessageSquare className="w-5 h-5 text-emerald-800 shrink-0" />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Forum Interaksi Guru & Siswa
            </h2>
            <p className="text-xs text-slate-500">
              Ruang tanya jawab materi, diskusi kelas, dan pengumuman pembelajaran secara real-time.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleCreateTopic(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                Jenis Topik
              </label>
              <select
                value={topicType}
                onChange={(e) => setTopicType(e.target.value as DiscussionTopicType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="diskusi">Diskusi Kelas</option>
                <option value="pertanyaan">Pertanyaan Materi</option>
                {canModerate && <option value="pengumuman">Pengumuman Guru</option>}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Judul Topik
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Tanya contoh bacaan Ikhfa Haqiqi"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Pesan</label>
            <textarea
              rows={3}
              required
              maxLength={4000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tuliskan pertanyaan, penjelasan tambahan, atau tanggapan Anda..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={posting || subjects.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{posting ? 'Mengirim...' : 'Kirim ke Forum'}</span>
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            Utas Diskusi ({rootTopics.length})
          </h3>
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
        </div>

        {rootTopics.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Belum ada topik diskusi. Mulai percakapan pertama dengan guru atau siswa di atas.
          </div>
        ) : (
          rootTopics.map((topic) => {
            const replies = discussions.filter((d) => d.parentId === topic.id);
            const canDeleteTopic =
              effectiveRole === 'admin' || topic.authorUid === userProfile.uid;

            return (
              <div key={topic.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      {topic.authorName} ({topic.authorRole}) · {topic.subjectName} · {topic.className} ·{' '}
                      <span className="capitalize">{topic.topicType}</span>
                    </p>
                    <h4 className="font-display text-base font-bold text-slate-900 mt-1">
                      {topic.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {topic.isResolved && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Terjawab</span>
                      </span>
                    )}
                    {canModerate && (
                      <button
                        type="button"
                        onClick={() => void handleToggleResolved(topic)}
                        className="px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
                      >
                        {topic.isResolved ? 'Buka Lagi' : 'Tandai Terjawab'}
                      </button>
                    )}
                    {canDeleteTopic && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(topic.id)}
                        aria-label="Hapus topik"
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {topic.message}
                </p>

                {replies.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    {replies.map((rep) => (
                      <div key={rep.id} className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <p className="text-xs font-semibold text-slate-800">
                            {rep.authorName}{' '}
                            <span className="font-normal text-slate-500 capitalize">
                              ({rep.authorRole})
                            </span>
                          </p>
                          {(effectiveRole === 'admin' || rep.authorUid === userProfile.uid) && (
                            <button
                              type="button"
                              onClick={() => void handleDelete(rep.id)}
                              className="text-xs text-red-700 hover:underline"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 whitespace-pre-wrap">{rep.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    maxLength={4000}
                    value={replyTexts[topic.id] || ''}
                    onChange={(e) =>
                      setReplyTexts((prev) => ({ ...prev, [topic.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendReply(topic);
                      }
                    }}
                    placeholder="Tulis balasan langsung..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSendReply(topic)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold rounded-lg shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Balas</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
