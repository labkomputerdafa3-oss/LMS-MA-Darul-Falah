import * as XLSX from 'xlsx';
import { clampString, LIMITS } from '../constants/validation';
import { SchoolClass } from '../types/lms';

export interface ParsedTeacherRow {
  nip: string;
  nama: string;
  mataPelajaranUtama: string;
  email: string;
  noHp: string;
  status: 'Aktif' | 'Nonaktif';
  valid: boolean;
  error?: string;
}

export interface ParsedStudentRow {
  nisn: string;
  nama: string;
  className: string;
  classId: string;
  jenisKelamin: 'L' | 'P';
  tahunMasuk: string;
  email: string;
  noHp: string;
  status: 'Aktif' | 'Lulus' | 'Pindah';
  valid: boolean;
  error?: string;
}

function normalizeHeader(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function pickColumn(row: Record<string, unknown>, aliases: string[]): string {
  for (const [key, value] of Object.entries(row)) {
    const norm = normalizeHeader(key);
    if (aliases.includes(norm) && value !== undefined && value !== null) {
      return String(value).trim();
    }
  }
  return '';
}

export async function parseTeacherSpreadsheet(file: File): Promise<ParsedTeacherRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) return [];

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });
  return rows.map((row) => {
    const nip = clampString(pickColumn(row, ['nip', 'nuptk', 'idguru', 'kodeguru']), LIMITS.NIP_NISN_MAX);
    const nama = clampString(pickColumn(row, ['nama', 'namaguru', 'namalengkap']), LIMITS.NAME_MAX);
    const mataPelajaranUtama = clampString(
      pickColumn(row, ['matapelajaran', 'matapelajaranutama', 'mapel', 'bidangstudi']),
      LIMITS.NAME_MAX,
    ) || 'Umum';
    const email = clampString(pickColumn(row, ['email', 'surel']), LIMITS.EMAIL_MAX).toLowerCase();
    const noHp = clampString(pickColumn(row, ['nohp', 'telepon', 'hp', 'whatsapp', 'notelepon']), LIMITS.PHONE_MAX);
    const rawStatus = pickColumn(row, ['status']).toLowerCase();
    const status: 'Aktif' | 'Nonaktif' = rawStatus === 'nonaktif' ? 'Nonaktif' : 'Aktif';

    const errors: string[] = [];
    if (!nip) errors.push('NIP wajib diisi');
    if (!nama) errors.push('Nama wajib diisi');

    return {
      nip,
      nama,
      mataPelajaranUtama,
      email,
      noHp,
      status,
      valid: errors.length === 0,
      error: errors.join(', '),
    };
  });
}

export async function parseStudentSpreadsheet(
  file: File,
  classes: SchoolClass[],
): Promise<ParsedStudentRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) return [];

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });
  const classLookup = new Map<string, SchoolClass>();
  for (const c of classes) {
    classLookup.set(c.name.toLowerCase().trim(), c);
  }

  return rows.map((row) => {
    const nisn = clampString(pickColumn(row, ['nisn', 'nis', 'idsiswa']), LIMITS.NIP_NISN_MAX);
    const nama = clampString(pickColumn(row, ['nama', 'namasiswa', 'namalengkap']), LIMITS.NAME_MAX);
    const rawClass = clampString(pickColumn(row, ['kelas', 'namakelas', 'rombel']), LIMITS.SHORT_LABEL_MAX);
    const matchedClass = classLookup.get(rawClass.toLowerCase());
    const rawGender = pickColumn(row, ['jeniskelamin', 'jk', 'gender', 'kelamin']).toUpperCase();
    const jenisKelamin: 'L' | 'P' = rawGender.startsWith('P') ? 'P' : 'L';
    const tahunMasuk =
      clampString(pickColumn(row, ['tahunmasuk', 'angkatan', 'tahun']), 10) ||
      String(new Date().getFullYear());
    const email = clampString(pickColumn(row, ['email', 'surel']), LIMITS.EMAIL_MAX).toLowerCase();
    const noHp = clampString(pickColumn(row, ['nohp', 'telepon', 'hp', 'whatsapp']), LIMITS.PHONE_MAX);
    const rawStatus = pickColumn(row, ['status']).toLowerCase();
    const status: 'Aktif' | 'Lulus' | 'Pindah' =
      rawStatus === 'lulus' ? 'Lulus' : rawStatus === 'pindah' ? 'Pindah' : 'Aktif';

    const errors: string[] = [];
    if (!nisn) errors.push('NISN wajib diisi');
    if (!nama) errors.push('Nama wajib diisi');
    if (!matchedClass) errors.push(`Kelas "${rawClass || '-'}" belum terdaftar`);

    return {
      nisn,
      nama,
      className: matchedClass ? matchedClass.name : rawClass,
      classId: matchedClass ? matchedClass.id : '',
      jenisKelamin,
      tahunMasuk,
      email,
      noHp,
      status,
      valid: errors.length === 0,
      error: errors.join(', '),
    };
  });
}

export function downloadTeacherTemplate() {
  const sample = [
    {
      NIP: '198504122010011008',
      Nama: 'H. Ahmad Fauzi, M.Pd.I',
      'Mata Pelajaran': 'Al-Qur\'an Hadits',
      Email: 'ahmad.fauzi@madarulfalah.sch.id',
      'No HP': '081234567890',
      Status: 'Aktif',
    },
    {
      NIP: '199007192019032014',
      Nama: 'Siti Nurhaliza, S.Pd',
      'Mata Pelajaran': 'Matematika',
      Email: 'siti.nurhaliza@madarulfalah.sch.id',
      'No HP': '081345678901',
      Status: 'Aktif',
    },
  ];
  const sheet = XLSX.utils.json_to_sheet(sample);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Data_Guru');
  XLSX.writeFile(book, 'Template_Data_Guru_MA_Darul_Falah.xlsx');
}

export function downloadStudentTemplate(sampleClassName = 'X-A') {
  const sample = [
    {
      NISN: '0084129011',
      Nama: 'Muhammad Rayhan Pratama',
      Kelas: sampleClassName,
      'Jenis Kelamin': 'L',
      'Tahun Masuk': '2025',
      Email: 'rayhan.pratama@madarulfalah.sch.id',
      'No HP': '085612349876',
      Status: 'Aktif',
    },
    {
      NISN: '0084129012',
      Nama: 'Aisyah Putri Rahmawati',
      Kelas: sampleClassName,
      'Jenis Kelamin': 'P',
      'Tahun Masuk': '2025',
      Email: 'aisyah.rahmawati@madarulfalah.sch.id',
      'No HP': '085723450987',
      Status: 'Aktif',
    },
  ];
  const sheet = XLSX.utils.json_to_sheet(sample);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Data_Siswa');
  XLSX.writeFile(book, 'Template_Data_Siswa_MA_Darul_Falah.xlsx');
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
    reader.readAsDataURL(file);
  });
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Gagal membaca teks berkas.'));
    reader.readAsText(file);
  });
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
