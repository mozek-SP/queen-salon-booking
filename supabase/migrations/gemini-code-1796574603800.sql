-- =====================================================================
-- Seed Data: Services for The Queen Salon and Spa
-- หมายเหตุ: ระยะเวลา (นาที) และราคา (บาท) เป็นค่าตั้งต้นสำหรับทดสอบระบบ
-- สามารถปรับแก้ให้ตรงกับเมนูล่าสุดของร้านก่อนรันใน Supabase SQL Editor
-- =====================================================================

INSERT INTO public.services (category, name_th, name_en, duration_mins, price_thb, is_active, sort_order)
VALUES
  -- 1. Hair Services (บริการทำผม)
  ('Hair', 'สระ-ไดร์ (ผมสั้น/กลาง)', 'Wash & Blow Dry (Short/Medium)', 45, 450, true, 10),
  ('Hair', 'สระ-ไดร์ (ผมยาว)', 'Wash & Blow Dry (Long)', 60, 550, true, 11),
  ('Hair', 'ตัดผมหญิง พร้อมสระ-เซ็ต', 'Ladies Haircut (Wash & Style)', 60, 800, true, 12),
  ('Hair', 'ตัดผมชาย พร้อมสระ-เซ็ต', 'Men Haircut (Wash & Style)', 45, 600, true, 13),
  ('Hair', 'ทรีตเมนต์บำรุงผมล้ำลึก (Hair Spa)', 'Deep Nourishing Hair Spa Treatment', 60, 1500, true, 14),
  ('Hair', 'ทำสีผมแฟชั่น / ปิดผมขาว (เริ่มต้น)', 'Hair Coloring / Root Touch-up (Starting)', 120, 2500, true, 15),
  ('Hair', 'ดัดผมดิจิตอล / ยืดวอลลุ่ม', 'Digital Perm / Volume Rebonding', 180, 3500, true, 16),

  -- 2. Nail Services (บริการทำเล็บ)
  ('Nails', 'ตัดแต่งหนัง-ตะไบเล็บมือ (Manicure)', 'Classic Manicure', 45, 400, true, 20),
  ('Nails', 'ตัดแต่งหนัง-ตะไบเล็บเท้า (Pedicure)', 'Classic Pedicure', 45, 450, true, 21),
  ('Nails', 'ทาสีเจลมือ (สีพื้น)', 'Gel Polish - Hands (Solid Color)', 60, 550, true, 22),
  ('Nails', 'ทาสีเจลเท้า (สีพื้น)', 'Gel Polish - Feet (Solid Color)', 60, 650, true, 23),
  ('Nails', 'สปามือ-เท้า ครบขั้นตอน (Hand & Foot Spa)', 'Luxury Hand & Foot Spa', 90, 1400, true, 24),
  ('Nails', 'ต่อเล็บอะคริลิค / พีวีซี + ทาสีเจล', 'Nail Extension + Gel Polish', 120, 1500, true, 25),
  ('Nails', 'ถอดสีเจล พร้อมบำรุงหน้าเล็บ', 'Gel Removal & Nail Care', 30, 200, true, 26),

  -- 3. Eyelash & Eyebrow (ต่อขนตาและคิ้ว)
  ('Lash & Brow', 'ต่อขนตาเส้นต่อเส้น (Classic 1:1)', 'Classic Eyelash Extension', 90, 1290, true, 30),
  ('Lash & Brow', 'ต่อขนตาวอลลุ่ม (Volume Lash)', 'Volume Eyelash Extension', 120, 1690, true, 31),
  ('Lash & Brow', 'ลิฟติ้งขนตา (Lash Lifting)', 'Keratin Lash Lifting', 60, 990, true, 32),
  ('Lash & Brow', 'ลิฟติ้งคิ้ว พร้อมกันคิ้ว (Brow Lamination)', 'Brow Lamination & Shaping', 60, 990, true, 33),

  -- 4. Spa & Massage (สปาและนวดผ่อนคลาย)
  ('Spa & Massage', 'นวดอโรมาออยล์ (60 นาที)', 'Aromatherapy Oil Massage (60 mins)', 60, 1200, true, 40),
  ('Spa & Massage', 'นวดอโรมาออยล์ (90 นาที)', 'Aromatherapy Oil Massage (90 mins)', 90, 1650, true, 41),
  ('Spa & Massage', 'นวดแผนไทย (60 นาที)', 'Traditional Thai Massage (60 mins)', 60, 750, true, 42),
  ('Spa & Massage', 'นวดคอ บ่า ไหล่ ออฟฟิศซินโดรม (60 นาที)', 'Neck, Shoulder & Back Relief (60 mins)', 60, 850, true, 43),
  ('Spa & Massage', 'สครับผิวกายสูตรออร์แกนิก (60 นาที)', 'Organic Body Scrub (60 mins)', 60, 1300, true, 44),
  ('Spa & Massage', 'ทรีตเมนต์บำรุงผิวหน้า (Facial Glow)', 'Hydrating & Glow Facial Treatment', 60, 1800, true, 45),

  -- 5. Waxing (บริการแว็กซ์)
  ('Waxing', 'แว็กซ์ใต้วงแขน', 'Underarm Waxing', 30, 400, true, 50),
  ('Waxing', 'แว็กซ์แขน (เต็มแขน)', 'Full Arm Waxing', 45, 700, true, 51),
  ('Waxing', 'แว็กซ์ขา (เต็มขา)', 'Full Leg Waxing', 60, 950, true, 52),
  ('Waxing', 'แว็กซ์บราซิเลียน (Brazilian Wax)', 'Brazilian Waxing', 45, 1300, true, 53);