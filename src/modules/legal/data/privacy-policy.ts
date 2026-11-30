export const privacyPolicySections = [
  {
    title: "1. Informasi yang Dikumpulkan",
    content:
      "Saat mendaftar dengan email, kami menyimpan nama, alamat email, dan password dalam bentuk hash (bukan teks asli). Saat masuk dengan Google, kami menerima nama, alamat email, foto profil, serta token akses dari Google. Jika Anda memakai fitur portfolio, kami menyimpan kode saham, jumlah lot, dan harga rata-rata yang Anda masukkan.",
  },
  {
    title: "2. Data Teknis dan Keamanan",
    content:
      "Untuk menjaga keamanan, kami mencatat data sesi (termasuk alamat IP dan jenis browser) serta alamat IP untuk membatasi permintaan berlebihan. Formulir masuk, daftar, lupa password, dan kirim ulang verifikasi dilindungi Cloudflare Turnstile, yang memproses sinyal teknis seperti alamat IP, informasi browser, dan karakteristik koneksi untuk membedakan manusia dari bot.",
  },
  {
    title: "3. Penggunaan Informasi",
    content:
      "Informasi digunakan untuk: (a) membuat akun dan memproses login, (b) mengirim email verifikasi dan pengaturan ulang password, (c) menampilkan portfolio milik Anda, (d) mencegah penyalahgunaan dan menjaga keamanan layanan, serta (e) memenuhi kewajiban hukum.",
  },
  {
    title: "4. Cookie dan Penyimpanan Browser",
    content:
      "Kami memakai cookie yang diperlukan untuk login dan menjaga sesi, yang berlaku hingga 30 hari. Pilihan tema terang atau gelap disimpan di penyimpanan lokal browser Anda. Cloudflare Turnstile dapat memakai penyimpanan atau cookie yang diperlukan untuk verifikasi keamanan.",
  },
  {
    title: "5. Penyedia Layanan Pihak Ketiga",
    content:
      "Kami memakai penyedia layanan yang memproses data sesuai fungsinya: Google (login), Resend (pengiriman email), Turso (basis data akun dan portfolio), Vercel (hosting), penyedia basis data Redis (pembatasan permintaan), dan Cloudflare (Turnstile). Server penyedia tersebut dapat berada di luar Indonesia. Pemrosesan oleh Cloudflare juga tunduk pada Turnstile Privacy Addendum di cloudflare.com/turnstile-privacy-policy.",
  },
  {
    title: "6. Berbagi Data",
    content:
      "Kami tidak menjual, menukar, atau menyewakan informasi pribadi Anda. Selain kepada penyedia layanan di atas, data hanya dibagikan jika diwajibkan oleh hukum atau untuk melindungi hak dan keamanan pengguna serta platform.",
  },
  {
    title: "7. Penyimpanan dan Penghapusan Data",
    content:
      "Data akun dan portfolio disimpan selama akun Anda aktif, atau lebih lama jika diwajibkan oleh hukum. Link verifikasi email dan pengaturan ulang password berlaku 1 jam. Anda dapat menghapus data portfolio sendiri dan meminta penghapusan akun beserta datanya kepada kami.",
  },
  {
    title: "8. Keamanan Data",
    content:
      "Kami menerapkan langkah keamanan yang wajar, antara lain koneksi terenkripsi (HTTPS), password yang di-hash, verifikasi email, dan pembatasan permintaan. Namun, tidak ada metode transmisi atau penyimpanan data yang sepenuhnya aman.",
  },
  {
    title: "9. Hak Anda",
    content:
      "Sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi, Anda berhak antara lain memperoleh informasi, mengakses dan meminta salinan, memperbaiki, menghapus data pribadi, serta menarik persetujuan atau menyatakan keberatan atas pemrosesan. Ajukan permintaan melalui kontak pengelola StockGo; kami dapat memverifikasi identitas Anda sebelum memprosesnya.",
  },
  {
    title: "10. Pengguna Anak",
    content:
      "Layanan ditujukan untuk pengguna berusia 18 tahun ke atas. Pengguna di bawah 18 tahun memerlukan persetujuan orang tua atau wali.",
  },
  {
    title: "11. Perubahan Kebijakan Privasi",
    content:
      "Kebijakan Privasi ini dapat diperbarui dari waktu ke waktu, dengan tanggal pembaruan ditampilkan di halaman ini. Dengan terus menggunakan layanan setelah perubahan, Anda menyetujui kebijakan yang telah diperbarui.",
  },
] as const;
