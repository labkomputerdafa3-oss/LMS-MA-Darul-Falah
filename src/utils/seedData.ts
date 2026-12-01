import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { SCHOOL_ID } from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';

export async function seedInitialSchoolData(adminUid: string, adminName: string): Promise<void> {
  const batch = writeBatch(db);
  const now = serverTimestamp();

  const yearActiveId = 'ta_2025_2026_ganjil';
  const yearPrevId = 'ta_2024_2025_genap';

  batch.set(doc(db, 'academicYears', yearActiveId), {
    schoolId: SCHOOL_ID,
    yearLabel: '2025/2026',
    semester: 'Ganjil',
    isActive: true,
    startDate: '2025-07-14',
    endDate: '2025-12-20',
    createdBy: adminUid,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'academicYears', yearPrevId), {
    schoolId: SCHOOL_ID,
    yearLabel: '2024/2025',
    semester: 'Genap',
    isActive: false,
    startDate: '2025-01-06',
    endDate: '2025-06-21',
    createdBy: adminUid,
    createdAt: now,
    updatedAt: now,
  });

  const classes = [
    {
      id: 'kls_x_a',
      name: 'X-A',
      tingkat: 'X',
      jurusan: 'Umum',
      waliKelasName: 'H. Ahmad Fauzi, M.Pd.I',
      capacity: 32,
    },
    {
      id: 'kls_xi_ipa_1',
      name: 'XI IPA 1',
      tingkat: 'XI',
      jurusan: 'IPA',
      waliKelasName: 'Siti Nurhaliza, S.Pd',
      capacity: 30,
    },
    {
      id: 'kls_xii_agama',
      name: 'XII Keagamaan',
      tingkat: 'XII',
      jurusan: 'Keagamaan',
      waliKelasName: 'Ust. Abdurrahman Wahid, Lc',
      capacity: 28,
    },
  ];

  for (const c of classes) {
    batch.set(doc(db, 'classes', c.id), {
      schoolId: SCHOOL_ID,
      name: c.name,
      tingkat: c.tingkat,
      jurusan: c.jurusan,
      waliKelasName: c.waliKelasName,
      academicYearId: yearActiveId,
      capacity: c.capacity,
      createdAt: now,
      updatedAt: now,
    });
  }

  const teachers = [
    {
      id: 'guru_fauzi',
      nip: '198504122010011008',
      nama: 'H. Ahmad Fauzi, M.Pd.I',
      mataPelajaranUtama: 'Al-Qur\'an Hadits',
      email: 'ahmad.fauzi@madarulfalah.sch.id',
      noHp: '081234567801',
    },
    {
      id: 'guru_siti',
      nip: '199007192019032014',
      nama: 'Siti Nurhaliza, S.Pd',
      mataPelajaranUtama: 'Matematika',
      email: 'siti.nurhaliza@madarulfalah.sch.id',
      noHp: '081234567802',
    },
    {
      id: 'guru_rahman',
      nip: '198811032015021004',
      nama: 'Ust. Abdurrahman Wahid, Lc',
      mataPelajaranUtama: 'Fikih & Bahasa Arab',
      email: 'abdurrahman@madarulfalah.sch.id',
      noHp: '081234567803',
    },
  ];

  for (const t of teachers) {
    batch.set(doc(db, 'teachers', t.id), {
      schoolId: SCHOOL_ID,
      nip: t.nip,
      nama: t.nama,
      mataPelajaranUtama: t.mataPelajaranUtama,
      status: 'Aktif',
      createdAt: now,
      updatedAt: now,
    });
    batch.set(doc(db, 'teacherContacts', t.id), {
      schoolId: SCHOOL_ID,
      teacherId: t.id,
      email: t.email,
      noHp: t.noHp,
      createdAt: now,
      updatedAt: now,
    });
    batch.set(doc(db, 'roleInvites', t.id), {
      schoolId: SCHOOL_ID,
      email: t.email,
      role: 'guru',
      recordId: t.id,
      nama: t.nama,
      classId: '',
      className: '',
      createdAt: now,
      updatedAt: now,
    });
  }

  const students = [
    {
      id: 'siswa_rayhan',
      nisn: '0084129011',
      nama: 'Muhammad Rayhan Pratama',
      classId: 'kls_x_a',
      className: 'X-A',
      jenisKelamin: 'L',
      tahunMasuk: '2025',
      email: 'rayhan.pratama@madarulfalah.sch.id',
      noHp: '085611223301',
    },
    {
      id: 'siswa_aisyah',
      nisn: '0084129012',
      nama: 'Aisyah Putri Rahmawati',
      classId: 'kls_x_a',
      className: 'X-A',
      jenisKelamin: 'P',
      tahunMasuk: '2025',
      email: 'aisyah.putri@madarulfalah.sch.id',
      noHp: '085611223302',
    },
    {
      id: 'siswa_ilham',
      nisn: '0079214503',
      nama: 'Ilham Maulana Hakim',
      classId: 'kls_xi_ipa_1',
      className: 'XI IPA 1',
      jenisKelamin: 'L',
      tahunMasuk: '2024',
      email: 'ilham.hakim@madarulfalah.sch.id',
      noHp: '085611223303',
    },
    {
      id: 'siswa_zahra',
      nisn: '0068142209',
      nama: 'Fatimah Az-Zahra',
      classId: 'kls_xii_agama',
      className: 'XII Keagamaan',
      jenisKelamin: 'P',
      tahunMasuk: '2023',
      email: 'fatimah.zahra@madarulfalah.sch.id',
      noHp: '085611223304',
    },
  ];

  for (const s of students) {
    batch.set(doc(db, 'students', s.id), {
      schoolId: SCHOOL_ID,
      nisn: s.nisn,
      nama: s.nama,
      classId: s.classId,
      className: s.className,
      jenisKelamin: s.jenisKelamin,
      tahunMasuk: s.tahunMasuk,
      status: 'Aktif',
      createdAt: now,
      updatedAt: now,
    });
    batch.set(doc(db, 'studentContacts', s.id), {
      schoolId: SCHOOL_ID,
      studentId: s.id,
      email: s.email,
      noHp: s.noHp,
      createdAt: now,
      updatedAt: now,
    });
    batch.set(doc(db, 'roleInvites', s.id), {
      schoolId: SCHOOL_ID,
      email: s.email,
      role: 'siswa',
      recordId: s.id,
      nama: s.nama,
      classId: s.classId,
      className: s.className,
      createdAt: now,
      updatedAt: now,
    });
  }

  const subjects = [
    {
      id: 'mapel_qh_xa',
      kode: 'PAI-QH10',
      nama: 'Al-Qur\'an Hadits',
      kelompok: 'PAI & Bahasa Arab',
      classId: 'kls_x_a',
      className: 'X-A',
      teacherId: 'guru_fauzi',
      teacherName: 'H. Ahmad Fauzi, M.Pd.I',
    },
    {
      id: 'mapel_mtk_xi',
      kode: 'UMM-MTK11',
      nama: 'Matematika Wajib',
      kelompok: 'Umum',
      classId: 'kls_xi_ipa_1',
      className: 'XI IPA 1',
      teacherId: 'guru_siti',
      teacherName: 'Siti Nurhaliza, S.Pd',
    },
    {
      id: 'mapel_fikih_xii',
      kode: 'PAI-FKH12',
      nama: 'Ushul Fikih',
      kelompok: 'PAI & Bahasa Arab',
      classId: 'kls_xii_agama',
      className: 'XII Keagamaan',
      teacherId: 'guru_rahman',
      teacherName: 'Ust. Abdurrahman Wahid, Lc',
    },
  ];

  for (const m of subjects) {
    batch.set(doc(db, 'subjects', m.id), {
      schoolId: SCHOOL_ID,
      kode: m.kode,
      nama: m.nama,
      kelompok: m.kelompok,
      classId: m.classId,
      className: m.className,
      teacherId: m.teacherId,
      teacherUid: adminUid,
      teacherName: m.teacherName,
      academicYearId: yearActiveId,
      createdAt: now,
      updatedAt: now,
    });
  }

  batch.set(doc(db, 'materials', 'mat_qh_bab1'), {
    schoolId: SCHOOL_ID,
    title: 'Bab 1: Autentisitas Al-Qur\'an & Ilmu Tajwid Dasar',
    description: 'Pengantar sejarah kodifikasi mushaf Al-Qur\'an serta hukum bacaan Nun Sukun dan Tanwin.',
    subjectId: 'mapel_qh_xa',
    subjectName: 'Al-Qur\'an Hadits',
    classId: 'kls_x_a',
    className: 'X-A',
    academicYearId: yearActiveId,
    teacherUid: adminUid,
    teacherName: 'H. Ahmad Fauzi, M.Pd.I',
    contentType: 'teks',
    contentBody:
      '1. Pengertian Al-Qur\'an secara bahasa dan istilah.\n2. Bukti kemurnian wahyu sejak masa Rasulullah SAW hingga kodifikasi Khalifah Utsman bin Affan RA.\n3. Hukum Nun Sukun dan Tanwin: Idzhar Halqi, Idgham Bighunnah, Idgham Bilaghunnah, Iqlab, dan Ikhfa Haqiqi.\n\nCatatan Praktik: Siapkan masing-masing 2 contoh ayat dari Juz 30 untuk didiskusikan pada pertemuan kelas.',
    fileName: '',
    fileMimeType: '',
    fileSize: 0,
    fileDataBase64: '',
    externalUrl: '',
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'materials', 'mat_mtk_matriks'), {
    schoolId: SCHOOL_ID,
    title: 'Bab 2: Operasi Matriks dan Determinan Ordo 3x3',
    description: 'Ringkasan konsep penjumlahan, perkalian matriks, dan metode Sarrus untuk determinan.',
    subjectId: 'mapel_mtk_xi',
    subjectName: 'Matematika Wajib',
    classId: 'kls_xi_ipa_1',
    className: 'XI IPA 1',
    academicYearId: yearActiveId,
    teacherUid: adminUid,
    teacherName: 'Siti Nurhaliza, S.Pd',
    contentType: 'teks',
    contentBody:
      'Perkalian dua matriks A (m x n) dan B (n x p) menghasilkan matriks C berordo (m x p).\nPastikan jumlah kolom matriks pertama sama dengan jumlah baris matriks kedua.\n\nUntuk determinan ordo 3x3, gunakan aturan Sarrus dengan menyalin dua kolom pertama ke sisi kanan matriks lalu menghitung selisih jumlah hasil kali diagonal utama dan diagonal sekunder.',
    fileName: '',
    fileMimeType: '',
    fileSize: 0,
    fileDataBase64: '',
    externalUrl: '',
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'assignments', 'tgs_qh_tajwid'), {
    schoolId: SCHOOL_ID,
    title: 'Identifikasi Hukum Bacaan Nun Sukun pada QS. Al-Mulk',
    instructions:
      'Tuliskan minimal 5 potongan ayat dari Surah Al-Mulk ayat 1-15 yang mengandung hukum Idzhar, Idgham, Iqlab, atau Ikhfa beserta penjelasannya.',
    subjectId: 'mapel_qh_xa',
    subjectName: 'Al-Qur\'an Hadits',
    classId: 'kls_x_a',
    className: 'X-A',
    academicYearId: yearActiveId,
    teacherUid: adminUid,
    teacherName: 'H. Ahmad Fauzi, M.Pd.I',
    dueDate: '2026-12-10',
    maxScore: 100,
    status: 'Aktif',
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'discussions', 'disk_pembuka_qh'), {
    schoolId: SCHOOL_ID,
    subjectId: 'mapel_qh_xa',
    subjectName: 'Al-Qur\'an Hadits',
    classId: 'kls_x_a',
    className: 'X-A',
    authorUid: adminUid,
    authorName: adminName,
    authorRole: 'admin',
    topicType: 'pengumuman',
    title: 'Selamat Datang di Portal Pembelajaran MA Darul Falah',
    message:
      'Assalamu\'alaikum warahmatullahi wabarakatuh. Seluruh materi, tugas, dan tanya jawab mata pelajaran untuk Tahun Ajaran 2025/2026 Semester Ganjil kini dapat diakses melalui forum ini.',
    parentId: '',
    isResolved: false,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialSchoolData');
  }
}
