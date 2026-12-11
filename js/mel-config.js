/* Target ITT 2026 (sumber: ITT Manggarai Nov 2026, sheet "5. ITT - 2026", kolom Total Project Targets).
   Ubah angka di sini kalau target ITT berubah. */
const MEL_ITT = [
  { kode:'IOA.1',  ind:'Jumlah CYWD yang menerima layanan perawatan dan rehabilitasi sesuai IRP', target:200, basis:'langsung',
    cara:'Anak unik yang sudah punya IRP (Perencanaan) dan minimal satu kunjungan CBR.' },
  { kode:'IOB.2',  ind:'Jumlah pekerja CBR/CBID yang memberikan dukungan langsung kepada CYWD', target:8, basis:'langsung',
    cara:'CBR Worker unik yang pernah mengisi Kobo (ada tanggal kunjungan).' },
  { kode:'IOB.1',  ind:'Jumlah rujukan efektif oleh jejaring berbasis komunitas kepada mitra dan penyedia layanan', target:100, basis:'perkiraan',
    cara:'Rujukan berstatus "sudah terhubung" di Sistem Rujukan. Batas "efektif" belum didefinisikan.' },
  { kode:'2.1.1',  ind:'Output 2.1.1 Jumlah orang tua dan pengasuh yang mengikuti orientasi mengenai IRP dan peran keluarga', target:160, basis:'perkiraan',
    cara:'Anak unik yang dikunjungi CBR (edukasi disampaikan lisan saat kunjungan, tidak tercatat di Kobo).' },
  { kode:'2.1.3',  ind:'Output 2.1.3 Jumlah sesi mentoring dan coaching teknis kepada keluarga untuk menerapkan strategi IRP di rumah', target:100, basis:'perkiraan',
    cara:'Total kunjungan CBR (satu entri Kobo = satu kunjungan).' }
];
