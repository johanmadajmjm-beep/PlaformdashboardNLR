/* Indikator ITT 2026 yang dihitung dari data Kobo (sumber: ITT Manggarai Nov 2026, sheet "5. ITT - 2026").
   ITT berlaku untuk semua SCN, jadi halaman hanya menampilkan capaian, tanpa target. */
const MEL_ITT = [
  { kode:'IOA.1',  ind:'Jumlah CYWD yang menerima layanan perawatan dan rehabilitasi sesuai IRP', basis:'langsung',
    cara:'Anak unik yang sudah punya IRP (Perencanaan) dan minimal satu kunjungan CBR.' },
  { kode:'IOB.2',  ind:'Jumlah pekerja CBR/CBID yang memberikan dukungan langsung kepada CYWD', basis:'langsung',
    cara:'CBR Worker unik yang mengisi Kobo (ada tanggal kunjungan).' },
  { kode:'IOB.1',  ind:'Jumlah rujukan efektif oleh jejaring berbasis komunitas kepada mitra dan penyedia layanan', basis:'perkiraan',
    cara:'Rujukan berstatus "sudah terhubung" di Sistem Rujukan. Batas "efektif" belum didefinisikan.' },
  { kode:'2.1.1',  ind:'Output 2.1.1 Jumlah orang tua dan pengasuh yang mengikuti orientasi mengenai IRP dan peran keluarga', basis:'perkiraan',
    cara:'Anak unik yang dikunjungi CBR (edukasi disampaikan lisan saat kunjungan, tidak tercatat di Kobo).' },
  { kode:'2.1.3',  ind:'Output 2.1.3 Jumlah sesi mentoring dan coaching teknis kepada keluarga untuk menerapkan strategi IRP di rumah', basis:'perkiraan',
    cara:'Total kunjungan CBR (satu entri Kobo = satu kunjungan).' }
];

/* Analisis kesesuaian IRP dengan temuan Data Awal dan Observasi ICF.
   Skala ICF 0-4 (makin tinggi makin besar masalah); skala dari MEL_ICF_MIN ke atas dianggap temuan berat. */
const MEL_ICF_MIN = 3;

/* Nama domain ICF, sama dengan halaman Observasi ICF */
const MEL_DOM = {
  mental:'Fungsi Mental dan Sistem Saraf', indra:'Fungsi Indra', suara:'Fungsi Suara dan Ucapan', jantung:'Fungsi Jantung dan Pernafasan',
  pencernaan:'Fungsi Pencernaan dan Metabolisme', reproduksi:'Fungsi Genitourinaria dan Reproduksi', gerak:'Fungsi Neuromuskuloskeletal dan Gerak', kulit:'Fungsi Kulit dan Struktur Terkait',
  belajar:'Mempelajari dan Menerapkan Pengetahuan', tugas:'Tugas dan Tuntutan Umum', komunikasi:'Komunikasi', mobilitas:'Mobilitas',
  perawatan_diri:'Perawatan Diri', rumah_tangga:'Kehidupan Rumah Tangga', interaksi:'Interaksi dan Hubungan Interpersonal', pendidikan:'Area Kehidupan Utama (Pendidikan)', sosial:'Kehidupan Bermasyarakat dan Sosial',
  coping:'Coping dan Resiliensi', gaya_hidup:'Gaya Hidup', karakter:'Karakter dan Kepribadian', kebiasaan:'Kebiasaan dan Rutinitas', preferensi:'Preferensi', agama:'Agama',
  produk:'Produk dan Teknologi', alam:'Lingkungan Alam', dukungan:'Dukungan dan Hubungan', sikap:'Sikap Masyarakat', layanan:'Layanan Sistem dan Kebijakan', ekonomi:'Situasi Ekonomi'
};

/* Aturan pencocokan: tujuan IRP dikenali dari kata kunci di teks tujuan.
   da  = kondisi di Data Awal yang mendukung tujuan itu (ragam disabilitas atau epilepsi)
   icf = domain Observasi ICF yang berkaitan dengan tujuan itu
   Ubah aturan di sini kalau jenis tujuan IRP bertambah. */
const MEL_RULES = [
  { key:'epilepsi',  label:'Pengobatan epilepsi',            kata:['epilepsi'],               da:{epilepsi:true},         icf:['mental'] },
  { key:'wicara',    label:'Terapi wicara dan alat bantu dengar', kata:['wicara','dengar'],    da:{ragam:['pendengaran']}, icf:['suara'] },
  { key:'gerak',     label:'Fisioterapi dan alat bantu gerak', kata:['fisioterapi','gerak'],  da:{ragam:['fisik']},       icf:['mobilitas','gerak'] },
  { key:'mata',      label:'Pemeriksaan mata dan alat bantu penglihatan', kata:['mata','penglihatan'], da:{ragam:['penglihatan']}, icf:['indra'] },
  { key:'pendidikan',label:'Pendidikan',                     kata:['pendidikan','sekolah'],   da:null,                    icf:['pendidikan','belajar'] },
  { key:'sosial',    label:'Penerimaan dan kegiatan masyarakat', kata:['masyarakat'],         da:null,                    icf:['sosial','interaksi','sikap'] },
  { key:'stimulasi', label:'Stimulasi dan layanan sesuai kebutuhan', kata:['stimulasi'],      da:{ragam:['intelektual','ganda']}, icf:[] }
];
