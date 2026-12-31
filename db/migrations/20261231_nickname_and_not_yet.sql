ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS nickname TEXT;

UPDATE public.users
SET nickname = username
WHERE nickname IS NULL OR BTRIM(nickname) = '';

ALTER TABLE public.users
  ALTER COLUMN nickname SET NOT NULL;

ALTER TABLE public.timetables
  DROP CONSTRAINT IF EXISTS timetables_time_check;

ALTER TABLE public.timetables
  ADD CONSTRAINT timetables_time_check CHECK (time IN (1000, 2100, 2130, 2200, 2230));
