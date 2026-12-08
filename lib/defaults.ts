import {
  DraftScoreMetadata,
  IdeaRecord,
  RepurposeData,
  ResultRecord,
} from './types';

export const DEFAULT_IDEAS: IdeaRecord[] = [
  {
    id: 'iqro',
    title: 'Iqro (Bacalah)',
    tags: ['Agama', 'Refleksi'],
    status: 'Draft',
    score: 88,
    badge: null,
    tone: 70,
    answers: {
      q1: 'Wahyu pertama itu perintah membaca, tapi kita malah paling malas baca.',
      q2: 'Orang rajin share, tapi tidak baca sampai habis sebelum komen.',
      q3: 'Iqro = perintah belajar, bukan sekadar baca huruf.',
    },
    generatedStyle: 'Sindiran Reflektif',
  },
  {
    id: 'cerdas',
    title: 'Kecerdasan adalah Basic',
    tags: ['Opini', 'Kecerdasan'],
    status: 'Ide',
    score: null,
    badge: null,
    tone: 50,
    answers: { q1: '', q2: '', q3: '' },
    generatedStyle: null,
  },
  {
    id: 'senyum',
    title: 'Tuhan pun senyum (sinis) melihatmu',
    tags: ['Refleksi', 'Agama'],
    status: 'Ide',
    score: null,
    badge: 'Rem Kuning',
    tone: 65,
    answers: { q1: '', q2: '', q3: '' },
    generatedStyle: null,
  },
  {
    id: 'reaksi',
    title: 'Minim Aksi Banyak Reaksi',
    tags: ['Sosial', 'Opini'],
    status: 'Digali',
    score: null,
    badge: null,
    tone: 60,
    answers: { q1: '', q2: '', q3: '' },
    generatedStyle: null,
  },
];

export const DEFAULT_RESULTS: ResultRecord[] = [
  {
    id: 'old-1',
    link: 'https://www.facebook.com/share/post-contoh',
    likes: 124,
    comments: 38,
    note: 'Komentar paling ramai di bagian pertanyaan penutup. Lain kali pertahankan hook 2 kalimat.',
  },
];

export const DEFAULT_DRAFT_TITLE = 'Iqro (Bacalah)';

export const DEFAULT_DRAFT_CONTENT = `Wahyu pertama yang turun itu bukan Sholatlah! Bukan Puasalah! Bukan Hafalkan! Tapi Bacalah!

Coba pikir. Nabi Muhammad saat itu belum disuruh sholat 5 waktu, belum disuruh puasa Ramadhan, belum disuruh ini itu. Yang pertama kali disuruh justru membaca. Padahal beliau tidak bisa baca tulis. Di gua Hira, sendirian, gelap, lalu datang perintah yang kedengarannya mustahil. Itu bukan kebetulan. Itu fondasi.

Iqro itu bukan cuma soal baca huruf. Iqro itu soal baca keadaan, baca manusia, baca zaman. Baca sebelum menilai. Baca sebelum menghakimi. Baca sebelum komen.

Tapi lihat kita sekarang. Wahyu pertamanya suruh baca, tapi kita paling malas baca. Artikel 2 paragraf saja sudah di-skip. Video 1 menit saja sudah dipercepat. Lalu dengan percaya diri kita debat, nyinyir, dan menghakimi sesuatu yang bahkan tidak kita baca sampai habis.

Kita hafal banyak dalil, tapi malas memahami konteksnya. Kita rajin share, tapi jarang cek sumbernya. Kita merasa paling benar, padahal fondasi pertamanya saja belum kita kerjakan: membaca.

Padahal Iqro itu undangan untuk jadi manusia yang berpikir. Tuhan tidak memulai agama ini dengan perintah untuk takut, tapi dengan perintah untuk belajar. Kalau kita saja masih malas membaca, jangan heran kalau kita mudah dibodohi, mudah diadu, dan mudah marah pada hal yang sebenarnya kita tidak pahami.

Jadi sebelum kita merasa sudah paling beriman, coba jujur ke diri sendiri. Kapan terakhir kali kamu membaca sesuatu sampai selesai, lalu itu mengubah cara kamu berpikir?`;

export const DEFAULT_SCORE_DATA: DraftScoreMetadata = {
  skor: {
    hook: 92,
    kejelasan: 90,
    panjang: 85,
    cerita: 84,
    cta: 88,
    potensi_komentar: 90,
    total: 88,
  },
  rem: {
    level: 'kuning',
    pesan:
      'Kalimat “Tuhan tidak memulai agama ini dengan perintah untuk takut” berpotensi dibaca terlalu menyederhanakan.',
    kalimat_asli:
      'Tuhan tidak memulai agama ini dengan perintah untuk takut, tapi dengan perintah untuk belajar.',
    kalimat_alternatif:
      'Wahyu pertama itu bukan dimulai dari perintah untuk takut, tapi dari ajakan untuk belajar.',
  },
  saran_gambar: {
    deskripsi_foto:
      'Foto orang duduk sendiri membaca buku di tempat sepi, cahaya redup, suasana tenang.',
    prompt_ai:
      'A man sitting alone in a dark cave reading an open book, soft light from above, contemplative, cinematic, realistic.',
  },
  judul_alternatif: [
    'Iqro Dulu, Baru Komen.',
    'Wahyu Pertama Itu Bukan Perintah Sholat, Tapi Membaca.',
  ],
  hook: 'Wahyu pertama yang turun itu bukan Sholatlah! Tapi Bacalah!',
  hashtag: ['#Iqro', '#Bacalah', '#Refleksi', '#Literasi'],
};

export const DEFAULT_REPURPOSE: RepurposeData = {
  threads:
    'Wahyu pertama itu bukan "Sholatlah!" Tapi "Bacalah!" Kita yang disuruh baca, malah paling malas baca. Pantas mudah diadu. Kapan terakhir kamu baca sampai selesai?',
  whatsapp:
    'Iqro dulu, baru komen. Wahyu pertama itu perintah membaca, bukan menghakimi. Baca dulu sampai habis, baru bicara.',
  instagram: `${DEFAULT_DRAFT_TITLE}\n\n${DEFAULT_DRAFT_CONTENT}\n\n#Iqro #Bacalah #Refleksi #Literasi #Renungan`,
};
