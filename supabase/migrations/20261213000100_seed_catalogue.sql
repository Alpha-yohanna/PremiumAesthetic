-- ------------------------------------------------------------------
-- Starting data: the shop's current categories, its sample catalogue and
-- the store settings row. Existing rows are never overwritten.
--
-- Every product here is a SAMPLE (placeholder = true): it is labelled as
-- such in the shop and the server refuses to sell it for real money.
-- Replace them with the real range from /admin → Products.
-- ------------------------------------------------------------------

insert into public.categories (id, name, sort_order) values
  ('cleansers', 'Cleansers', 10),
  ('serums', 'Serums', 20),
  ('moisturisers', 'Moisturisers', 30),
  ('sun-protection', 'Sun Protection', 40),
  ('treatments', 'Targeted Care', 50),
  ('body', 'Body Care', 60)
on conflict do nothing;

insert into public.products (id, name, category_id, size, short_description, description, price, stock, status, bestseller, placeholder, visual) values
  ('gentle-hydrating-cleanser', 'Gentle Hydrating Cleanser', 'cleansers', '150 ml', 'A gentle, everyday face cleanser.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 18000, 24, 'active', true, true, '{"shape":"pump","tint":"#d9e5dc"}'),
  ('clarifying-foaming-wash', 'Clarifying Foaming Wash', 'cleansers', '200 ml', 'A foaming wash for oily and combination skin.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 21500, 18, 'active', false, true, '{"shape":"tube","tint":"#e9f0ea"}'),
  ('brightening-vitamin-c-serum', 'Brightening Vitamin C Serum', 'serums', '30 ml', 'A lightweight daily serum for a radiant-looking complexion.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 38000, 12, 'active', true, true, '{"shape":"dropper","tint":"#efe3cc"}'),
  ('hyaluronic-hydration-serum', 'Hyaluronic Hydration Serum', 'serums', '30 ml', 'A water-light serum that layers easily under moisturiser.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 32000, 15, 'active', false, true, '{"shape":"dropper","tint":"#d9e5dc"}'),
  ('niacinamide-balancing-serum', 'Niacinamide Balancing Serum', 'serums', '30 ml', 'A balancing serum for everyday use.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 29500, 0, 'active', false, true, '{"shape":"dropper","tint":"#e9f0ea"}'),
  ('barrier-repair-moisturiser', 'Barrier Repair Moisturiser', 'moisturisers', '50 ml', 'A comforting cream for daily moisture.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 34000, 20, 'active', true, true, '{"shape":"jar","tint":"#efe3cc"}'),
  ('oil-free-gel-moisturiser', 'Oil-Free Gel Moisturiser', 'moisturisers', '50 ml', 'A fresh gel texture for oily and combination skin.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 27000, 9, 'active', false, true, '{"shape":"jar","tint":"#d9e5dc"}'),
  ('invisible-daily-sunscreen-spf50', 'Invisible Daily Sunscreen SPF 50', 'sun-protection', '50 ml', 'A sheer, everyday sunscreen.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 25000, 30, 'active', true, true, '{"shape":"tube","tint":"#efe3cc"}'),
  ('tinted-mineral-sunscreen', 'Tinted Mineral Sunscreen', 'sun-protection', '40 ml', 'A tinted mineral sunscreen for daily wear.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 28000, 6, 'active', false, true, '{"shape":"pump","tint":"#e6d3b8"}'),
  ('gentle-exfoliating-toner', 'Gentle Exfoliating Toner', 'treatments', '120 ml', 'A leave-on toner for smoother-feeling skin.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 24000, 14, 'active', false, true, '{"shape":"bottle","tint":"#e9f0ea"}'),
  ('overnight-renewal-mask', 'Overnight Renewal Mask', 'treatments', '75 ml', 'A once-weekly overnight treatment mask.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 36000, 8, 'active', false, true, '{"shape":"jar","tint":"#d9e5dc"}'),
  ('smoothing-body-lotion', 'Smoothing Body Lotion', 'body', '250 ml', 'A daily body lotion with a silky finish.', 'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.', 22000, 16, 'active', false, true, '{"shape":"pump","tint":"#efe3cc"}')
on conflict do nothing;

insert into public.store_settings (store_name, tagline, phone, whatsapp) values
  ('Premium Skin Aesthetics', 'Where Skin Confidence Meets Exceptional Care.', '+234 708 559 3686', '+234 708 559 3686')
on conflict do nothing;
