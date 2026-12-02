-- LehrReich Studio – 5 weitere Promo-Monatscodes (Batch 2, je 30 Tage Pro, je 1x einlösbar)
-- Einmalig im Supabase SQL Editor ausführen (100 % idempotent).

insert into public.promo_codes (code, label, duration_days, max_uses, active)
values
  ('LR-W3YX-B6SW', 'Freimonat #11', 30, 1, true),
  ('LR-979D-J9TW', 'Freimonat #12', 30, 1, true),
  ('LR-GA95-2Q9F', 'Freimonat #13', 30, 1, true),
  ('LR-Q7Q6-E4RS', 'Freimonat #14', 30, 1, true),
  ('LR-7K38-LEZT', 'Freimonat #15', 30, 1, true)
on conflict (code) do nothing;
