-- =====================================================================
-- Migration 0002: seed service catalog (modeled after The Queen Salon and Spa)
-- Prices are reference values — adjust in Supabase Table Editor or /admin.
-- =====================================================================

insert into public.services (category, name_th, name_en, duration_mins, price_thb, sort_order)
select * from (values
  -- Haircut & Styling
  ('Haircut & Styling', 'ตัดผมชาย',                        'Men''s Haircut',                         45,   899, 10),
  ('Haircut & Styling', 'ตัดผมหญิง (รวมไดร์จัดทรง)',         'Women''s Haircut (incl. Blow-dry)',       60,  1099, 20),
  ('Haircut & Styling', 'สระไดร์ ชาย',                      'Men''s Shampoo & Blow-dry',              30,   449, 30),
  ('Haircut & Styling', 'สระไดร์ หญิง (Dyson Airwrap)',      'Women''s Shampoo & Blow-dry (Airwrap)',  45,   599, 40),

  -- Head Spa & Scalp
  ('Head Spa & Scalp', 'เฮดสปา Signature 10 ขั้นตอน',        'Signature Head Spa (10 Steps)',          60,  1499, 10),
  ('Head Spa & Scalp', 'สปาหนังศีรษะออร์แกนิกออยล์ 16 ขั้นตอน', 'Organic Oil Scalp Spa (16 Steps)',       60,  1599, 20),
  ('Head Spa & Scalp', 'แฮร์สปาคาเวียร์เกาหลี 17 ขั้นตอน',     'Korean Caviar Hair Spa (17 Steps)',      90,  1999, 30),
  ('Head Spa & Scalp', 'ดีท็อกซ์หนังศีรษะ Davines 20 ขั้นตอน', 'Davines Scalp Detox (20 Steps)',        120,  2999, 40),

  -- Hair Treatment
  ('Hair Treatment', 'ทรีทเมนต์ Milbon 5 ขั้นตอน',            'Milbon 5-Step Treatment',                60,  1499, 10),
  ('Hair Treatment', 'เคราตินเกาหลี',                        'Korean Keratin Treatment',              120,  3999, 20),

  -- Color & Chemical
  ('Color & Chemical', 'ทำสีเติมโคน',                         'Root Touch-up Color',                   90,  1999, 10),
  ('Color & Chemical', 'ทำสีผมทั้งศีรษะ',                      'Full Hair Color',                      120,  2999, 20),
  ('Color & Chemical', 'ดัดผม (Cold Perm)',                  'Cold Perm',                            150,  3499, 30),
  ('Color & Chemical', 'ยืดผม / รีบอนด์',                      'Straightening / Rebonding',            180,  3499, 40)
) as v(category, name_th, name_en, duration_mins, price_thb, sort_order)
where not exists (select 1 from public.services);
