# Deteksi Objek dan Warna

Aplikasi web Python untuk mendeteksi objek melalui kamera depan perangkat, mengenali kelas objek dengan YOLOv8n, lalu memperkirakan warna dominan dan menampilkan nama warna, kode HEX, serta nilai RGB.

## Teknologi
- Python dan Flask untuk backend.
- YOLOv8n dari Ultralytics untuk deteksi objek.
- OpenCV dan NumPy untuk estimasi warna dominan.
- HTML, CSS, dan JavaScript untuk antarmuka serta akses kamera browser.

## Persyaratan
- Python 3.10 atau lebih baru.
- Browser modern dengan izin kamera.
- Koneksi internet pada penggunaan pertama untuk mengunduh model `yolov8n.pt`.

## Instalasi di Windows

1. Buka folder project di VS Code.
2. Buat virtual environment:

```bash
python -m venv .venv
```

3. Aktifkan environment:

```bash
.venv\Scripts\activate
```

4. Install library:

```bash
pip install -r requirements.txt
```

5. Jalankan aplikasi:

```bash
python app.py
```

6. Buka alamat berikut di browser:

```
http://127.0.0.1:5000
```

7. Tekan **Aktifkan kamera**, izinkan akses kamera, lalu arahkan objek ke kamera depan.

## Cara kerja
1. Browser mengambil frame dari kamera depan menggunakan `getUserMedia()`.
2. Browser mengirim frame ke endpoint Flask `/detect`.
3. YOLOv8n mendeteksi objek dan menghasilkan bounding box.
4. OpenCV mengambil area objek dan menghitung warna dominan.
5. Backend mengirim nama kelas objek, confidence, nama warna terdekat, kode HEX, dan RGB ke browser.

## Catatan hasil warna
Model YOLO bawaan mengenali kelas objek umum dari dataset COCO, bukan semua benda. Estimasi warna mengambil sampel area tengah bounding box, sehingga latar belakang, pantulan cahaya, bayangan, dan objek bermotif dapat memengaruhi hasil. Kode HEX menunjukkan warna RGB hasil estimasi, sedangkan nama warna dipilih dari kategori warna terdekat.

## Akses kamera dari perangkat lain
Browser umumnya mensyaratkan HTTPS untuk akses kamera. `localhost` tetap diizinkan untuk pengujian pada perangkat yang menjalankan server. Untuk membuka aplikasi dari ponsel melalui jaringan lokal atau internet, gunakan alamat HTTPS dan pastikan perangkat dapat menjangkau server.

## Konfigurasi model
Secara default aplikasi memakai `yolov8n.pt`. Ganti model melalui environment variable `YOLO_MODEL` jika ingin memakai model Ultralytics lain yang kompatibel.
