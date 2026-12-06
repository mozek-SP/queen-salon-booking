# The Queen Salon and Spa — Omnichannel Booking System (Phase 1)

ระบบจองคิวออนไลน์ Next.js (App Router) + Supabase + Google Calendar/Sheets Sync + LINE OA/LIFF

## โครงสร้าง

```
app/
  page.tsx                    หน้าแรก (รองรับ ?source=)
  book/page.tsx               Booking wizard (บริการ → วัน/เวลา → ข้อมูล → ยืนยัน)
  booking/[code]/page.tsx     หน้าสรุป/ยืนยันการจอง
  admin/login                 Supabase Auth login
  admin/(panel)/              Dashboard การจอง, บริการ/ราคา, ตั้งค่าร้าน
  api/services                GET บริการที่เปิดอยู่
  api/availability            GET ?date=YYYY-MM-DD&duration=XX
  api/bookings                POST สร้างการจอง (atomic RPC → Google sync → LINE)
  api/line/webhook            LINE Messaging API webhook
  api/cron/sync-retry         Retry Google sync ที่ค้าง/ล้มเหลว
lib/
  availability.ts             คำนวณ slot ว่าง (logic เดียวกับ RPC)
  sync.ts                     One-way sync Supabase → Google (ไม่ throw, บันทึก sync_status)
  google/                     Calendar + Sheets (Service Account)
  channels/                   Channel Adapter (LINE ใช้งานได้, Meta = Phase 2 stub)
  liff.ts                     LIFF hook (prefill ชื่อ + lineUserId)
supabase/migrations/          SQL schema, RLS, create_booking_atomic, seed บริการ
proxy.ts                      ป้องกัน /admin (Next.js 16 proxy)
```

## Booking pipeline & resilience

1. `create_booking_atomic` — lock แถว `shop_settings` (`FOR UPDATE`) → snapshot ราคา/เวลาจากตาราง `services` (ไม่เชื่อราคาจาก client) → ตรวจเวลาทำการ/วันหยุด → ตรวจ peak concurrency เทียบ `max_concurrent_bookings` → upsert ลูกค้า → สร้าง `QS-YYYYMMDD-NNN`
2. ตอบกลับลูกค้าทันที (201)
3. ใน `after()` (หลังส่ง response): sync Google Calendar + Sheets → บันทึก `google_calendar_event_id`, `google_sheet_row_index`, `sync_status`
4. ส่ง Flex Message ยืนยันให้ลูกค้าทาง LINE + แจ้งเตือนแอดมิน
5. ถ้า Google ล้มเหลว → `sync_status = failed` + `sync_error` → retry ได้จาก cron หรือปุ่ม "Sync ใหม่" ใน /admin

## Setup

### 1. Supabase
1. สร้างโปรเจกต์ → SQL Editor → รัน `supabase/migrations/0001_init.sql` แล้ว `0002_seed_services.sql`
2. Authentication → Users → สร้าง user ของแอดมิน แล้วรัน:
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'admin@example.com';
   ```
3. แนะนำ: ปิด "Allow new users to sign up" ใน Auth settings

### 2. Google Service Account
1. Google Cloud Console → เปิด **Google Calendar API** และ **Google Sheets API**
2. สร้าง Service Account → Keys → JSON → นำ `client_email` และ `private_key` ไปใส่ env
3. Google Calendar → Settings ของปฏิทินร้าน → Share with specific people → ใส่อีเมล service account สิทธิ์ **Make changes to events** → คัดลอก Calendar ID
4. Google Sheets → สร้างไฟล์ที่มีแท็บชื่อ `Bookings` → Share ให้ service account เป็น **Editor** → คัดลอก Spreadsheet ID จาก URL (header จะถูกสร้างอัตโนมัติ)

### 3. LINE
1. LINE Developers → Messaging API channel → คัดลอก Channel secret + Channel access token
2. Webhook URL: `https://<your-domain>/api/line/webhook` (เปิด Use webhook)
3. สร้าง LINE Login channel → เพิ่ม LIFF app: Endpoint `https://<your-domain>/book?source=line`, Size Full, Scope `profile openid` → คัดลอก LIFF ID
4. ตั้ง Rich Menu ปุ่ม "จองคิว" ลิงก์ไป `https://liff.line.me/<LIFF_ID>`
5. หา userId/groupId ของแอดมิน: พิมพ์ `myid` ในแชทกับ OA (หรือในกลุ่มที่เชิญ OA เข้า) → ใส่ใน `LINE_ADMIN_TARGET_IDS`

### 4. Run
```bash
cp .env.example .env.local   # แล้วกรอกค่า
npm install
npm run dev
```

### 5. Deploy (Vercel)
- ใส่ env ทั้งหมดใน Vercel Project Settings (รวม `CRON_SECRET`)
- `vercel.json` ตั้ง cron retry วันละครั้ง (ข้อจำกัด Hobby plan) — ถ้าใช้ Pro เปลี่ยนเป็น `*/10 * * * *` ได้

## Channel links
| ช่องทาง | ลิงก์ |
|---|---|
| LINE | `https://liff.line.me/<LIFF_ID>` |
| WhatsApp | `https://<domain>/book?source=whatsapp` |
| Facebook | `https://<domain>/book?source=facebook` |
| Instagram | `https://<domain>/book?source=instagram` |
| Web | `https://<domain>/book` |

## Phase 2 (เตรียมโครงไว้แล้ว)
Implement `lib/channels/meta.ts` (WhatsApp Cloud API, Messenger Send API, Instagram Messaging) — pipeline และ registry ใน `lib/channels/index.ts` ไม่ต้องแก้ เพิ่ม webhook route `/api/meta/webhook` และบันทึก `whatsapp_phone` / `meta_psid` / `ig_scoped_id` ลง `customers`
