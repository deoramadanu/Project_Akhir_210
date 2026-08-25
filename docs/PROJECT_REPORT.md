# LAPORAN FINAL PROJECT — WeatherHub SaaS API

## 1. Identitas Project
**Nama:** WeatherHub SaaS API  
**Konsep:** SaaS penyedia data cuaca melalui REST API dengan API Key.  
**Stack:** Express.js, PostgreSQL/Supabase, JWT, bcrypt, Vercel, HTML/CSS/JavaScript.  

## 2. Latar Belakang
WeatherHub dibuat sebagai contoh layanan Software as a Service yang menyediakan data kepada aplikasi lain melalui API. Pengguna dapat membuat akun, login menggunakan JWT, membuat API Key, lalu memakai API Key tersebut untuk mengambil data cuaca terstruktur. Konsep ini meniru pola layanan API modern seperti weather API atau gateway API: dashboard memakai autentikasi pengguna, sedangkan aplikasi konsumen memakai API Key.

## 3. Fitur
1. Register dan login.
2. Password di-hash menggunakan bcrypt.
3. JWT dengan masa berlaku 2 jam.
4. Pembuatan dan pencabutan API Key.
5. API publik terlindungi X-API-Key.
6. Endpoint data cuaca dengan pencarian kota/negara.
7. Endpoint daftar seluruh kota.
8. Logging penggunaan API per API Key.
9. Rate limiting dan Helmet.
10. 50 data cuaca siap pakai.
11. Dashboard sederhana dan dokumentasi API.
12. Deployment target Vercel + Supabase.

## 4. Arsitektur
Client/dashboard → Express.js di Vercel → middleware JWT/API Key → PostgreSQL Supabase. Setiap request API Key dicatat ke tabel api_usage. Data cuaca disimpan di weather_data.

## 5. Database dan ERD
Entitas utama: users, api_keys, weather_data, api_usage.

### ERD
```mermaid
erDiagram
    USERS ||--o{ API_KEYS : owns
    API_KEYS ||--o{ API_USAGE : generates
    USERS {
      uuid id PK
      varchar name
      varchar email UK
      text password_hash
      timestamptz created_at
    }
    API_KEYS {
      uuid id PK
      uuid user_id FK
      varchar name
      text key_hash UK
      varchar key_prefix
      boolean is_active
      timestamptz last_used_at
      timestamptz created_at
    }
    WEATHER_DATA {
      bigint id PK
      varchar city
      varchar country
      numeric latitude
      numeric longitude
      numeric temperature_c
      numeric feels_like_c
      integer humidity_percent
      numeric wind_kph
      varchar condition
      numeric pressure_hpa
      numeric visibility_km
      timestamptz recorded_at
    }
    API_USAGE {
      bigint id PK
      uuid api_key_id FK
      varchar endpoint
      varchar method
      integer status_code
      integer response_ms
      timestamptz requested_at
    }
```

## 6. Use Case Diagram
```mermaid
flowchart LR
    U[User / Developer]
    A[Admin/Operator]
    R((Register))
    L((Login JWT))
    K((Create API Key))
    V((Revoke API Key))
    W((Request Weather Data))
    C((List Cities))
    G((View Usage Logs))
    M((Manage Weather Data))
    U --> R
    U --> L
    U --> K
    U --> V
    U --> W
    U --> C
    U --> G
    A --> M
    W -->|requires| K
    G -->|requires| L
    V -->|requires| L
    K -->|requires| L
```

## 7. Activity Diagram / User Flow
```mermaid
flowchart TD
    S([Start]) --> R[Register account]
    R --> L[Login]
    L --> J{JWT valid?}
    J -- No --> L
    J -- Yes --> D[Dashboard]
    D --> K[Create API Key]
    K --> SAVE[Save API Key securely]
    SAVE --> APP[Application sends X-API-Key]
    APP --> AUTH{API Key active?}
    AUTH -- No --> E[401 Unauthorized]
    AUTH -- Yes --> Q[Query weather_data]
    Q --> LOG[Record api_usage]
    LOG --> RESP[Return JSON response]
    RESP --> END([End])
```

## 8. API Endpoint
| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| POST | /api/auth/register | - | Membuat akun |
| POST | /api/auth/login | - | Menghasilkan JWT |
| GET | /api/me | JWT | Profil user |
| GET | /api/keys | JWT | Daftar API key |
| POST | /api/keys | JWT | Generate API key |
| DELETE | /api/keys/:id | JWT | Revoke key |
| GET | /api/usage | JWT | Log penggunaan |
| GET | /api/v1/weather?city=Yogyakarta | API Key | Cari weather |
| GET | /api/v1/weather/:city | API Key | Detail satu kota |
| GET | /api/v1/cities | API Key | Semua kota |

## 9. Keamanan
JWT hanya digunakan untuk akses dashboard/user resources. API Key tidak disimpan dalam bentuk plaintext; database hanya menyimpan SHA-256 hash dan prefix untuk identifikasi. Password disimpan sebagai bcrypt hash. API memiliki rate limiting, Helmet dan CORS. Secret serta database URL disimpan sebagai environment variables.

## 10. Data
Dataset awal terdiri dari 50 kota dengan field lokasi, temperatur, feels-like, kelembapan, kecepatan angin, kondisi, tekanan, visibility dan timestamp. Data ini cukup kompleks untuk mendemonstrasikan filtering, relational logging dan response JSON.

## 11. Deployment
Frontend dan Express API berada pada satu project yang dapat di-deploy ke Vercel. PostgreSQL menggunakan Supabase. Environment variables yang wajib di Vercel: DATABASE_URL dan JWT_SECRET. Setelah deployment, endpoint `/api/health` digunakan untuk verifikasi koneksi database.

## 12. Pengujian
Contoh alur pengujian:
1. Register user.
2. Login dan simpan JWT.
3. Create API Key.
4. Call `/api/v1/cities` menggunakan header `X-API-Key`.
5. Call `/api/v1/weather?city=Yogyakarta`.
6. Cek `/api/usage` dengan JWT.
7. Revoke API key.
8. Ulangi request API dan pastikan hasilnya 401.

## 13. Kesimpulan
WeatherHub memenuhi pola SaaS API sederhana: user account + JWT, API key untuk akses produk, database relasional, data awal minimal 50 record, logging pemakaian, dokumentasi endpoint dan arsitektur deployment Vercel/Supabase.
