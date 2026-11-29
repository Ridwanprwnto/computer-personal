---
lang: 'id'
title: 'Digitalisasi Infrastruktur Warehouse: Dari Virtualisasi hingga Aplikasi Mobile'
publishedAt: '2026-04-19'
summary: 'Membangun sistem manajemen pergudangan (WMS) yang modern dengan infrastruktur virtualisasi, pipeline DevOps CI/CD, monitoring, dan pengembangan lintas platform.'
tags: 'WMS, DevOps, Virtualization, Proxmox, React Native, Svelte, Express.js'
---

Dalam era industri modern, efisiensi dan keakuratan data dalam manajemen gudang adalah sebuah keharusan. Untuk menjawab tantangan tersebut, saya telah mengembangkan dan mengimplementasikan sistem **Warehouse Management System (WMS)** yang didukung oleh infrastruktur IT yang handal dan arsitektur aplikasi yang terukur.

Artikel ini membahas bagaimana proses digitalisasi tersebut dibangun dari tingkat infrastruktur server hingga ke genggaman pengguna melalui aplikasi mobile. Semua komponen ini saling terintegrasi membentuk satu ekosistem sistem informasi yang utuh.

## 1. Virtualisasi Infrastruktur (Proxmox VE & Linux)

Langkah pertama dalam digitalisasi ini adalah memastikan ketersediaan server yang _highly available_ dan efisien dalam penggunaan sumber daya. Saya membangun infrastruktur virtualisasi menggunakan **Proxmox VE** dengan konfigurasi _High Availability (HA) Cluster_.

- **Optimalisasi Resource:** Dengan Proxmox, beberapa _Virtual Machine_ (VM) dan container (LXC) dijalankan dalam server fisik yang sama, sehingga biaya perangkat keras dapat ditekan tanpa mengorbankan performa.
- **Linux System:** Sistem operasi utama yang mendasari infrastruktur ini adalah Linux, yang memberikan stabilitas, keamanan, dan fleksibilitas dalam pengelolaan _services_.

## 2. Praktik DevOps: CI/CD Pipeline dan Monitoring

Untuk memastikan aplikasi WMS selalu mutakhir dan minim _downtime_ saat _deployment_, saya mengadopsi kultur DevOps secara penuh.

- **CI/CD Pipeline (Jenkins & Docker):** Setiap perubahan kode otomatis melalui proses _Continuous Integration_ dan _Continuous Deployment_ menggunakan Jenkins. Aplikasi di-build menjadi image **Docker** dan di-_deploy_ ke lingkungan _staging_ maupun _production_ secara otomatis.
- **API Gateway & Monitoring:** Seluruh lalu lintas data dikelola menggunakan **Kong API Gateway**. Selain itu, sistem ini dimonitoring secara _real-time_ menggunakan **Prometheus** untuk metrik, **Grafana** untuk visualisasi _dashboard_, serta kombinasi **Fluent Bit** dan **Loki** untuk sentralisasi _logging_. Jika terjadi anomali atau _error_ 500, tim dapat segera melakukan investigasi.

## 3. WMS Server (Express.js & PostgreSQL)

Otak dari sistem pergudangan ini adalah **WMS Server**. Back-end ini bertanggung jawab memproses _business logic_, mengelola _inventory_, _stock opname_, manajemen _planogram_, dan autentikasi.

- **Teknologi:** Dibangun menggunakan **Express.js** yang memberikan performa asinkron yang cepat.
- **Database:** Memanfaatkan ketangguhan **PostgreSQL** untuk menjaga integritas data transaksional yang kompleks. Relasi antar tabel produk, lokasi rak (planogram), dan riwayat mutasi stok dikelola di sini.

## 4. WMS Web Client (Svelte)

Untuk level manajerial dan administrasi di back-office, saya mengembangkan **WMS Client** berbasis web.

- **Teknologi Svelte & SvelteKit:** Dipilih karena menghasilkan _bundle_ aplikasi yang sangat kecil dan reaktif tanpa _virtual DOM_, membuat _loading_ halaman dan interaksi tabel data dalam jumlah besar terasa sangat mulus.
- **Fitur:** Mencakup _dashboard_ monitoring, eksport laporan (_Export to Excel_ menggunakan SheetJS), master data barang, dan konfigurasi master _planogram_.

## 5. WMS Mobile Client (React Native)

Digitalisasi tidak akan lengkap tanpa mobilitas di lapangan. Pekerja gudang (operator) membutuhkan alat yang praktis saat berkeliling lorong rak. Oleh karena itu, saya membangun **WMS Mobile Client**.

- **Teknologi React Native:** Memungkinkan pengembangan aplikasi _cross-platform_ (Android/iOS) dengan satu _codebase_. Aplikasi ini juga menggunakan **Zustand** untuk manajemen _state_ yang ringan.
- **Penggunaan Lapangan:** Aplikasi ini digunakan untuk _scanning barcode_, _update_ stok secara _real-time_, memandu _picker_ ke lokasi rak yang tepat, hingga proses audit inventaris (seperti pada project SOBI).

---

### Kesimpulan

Proyek digitalisasi ini bukan sekadar membuat satu aplikasi, melainkan **membangun sebuah ekosistem**. Mulai dari pondasi _hardware_ yang divirtualisasi (Proxmox), otomatisasi dan monitoring (DevOps/Jenkins/Grafana), layanan data pusat (Express.js/PostgreSQL), hingga antarmuka untuk admin (Svelte) dan operator lapangan (React Native). Semuanya bersinergi menciptakan manajemen gudang yang efisien, transparan, dan modern.

Jika Anda tertarik untuk berdiskusi lebih lanjut mengenai arsitektur sistem atau DevOps, silakan hubungi saya melalui halaman [Contact](/contact).
