-- ==========================================================================
-- FIX SCRIPT - run this once in the Supabase SQL Editor.
-- Safe to run more than once if needed (uses IF NOT EXISTS / DROP-then-CREATE).
-- ==========================================================================

-- 1. Create the missing homepage_images table (this table never existed,
--    which is why homepage banner uploads never actually reached the database)
CREATE TABLE IF NOT EXISTS public.homepage_images (
    id TEXT PRIMARY KEY,
    title TEXT,
    url TEXT NOT NULL,
    display_order INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.homepage_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read Homepage Images" ON public.homepage_images;
CREATE POLICY "Public Read Homepage Images" ON public.homepage_images FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin Write Homepage Images" ON public.homepage_images;
CREATE POLICY "Admin Write Homepage Images" ON public.homepage_images
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 2. Fix every other admin-managed table. The admin login screen is a simple
--    password check, not a real Supabase account, so admin saves arrive using
--    the public anon key. The original policies only allowed the "authenticated"
--    role to write, which silently rejected every save from the admin panel.
DROP POLICY IF EXISTS "Admin Full Categories" ON public.categories;
CREATE POLICY "Admin Full Categories" ON public.categories
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admin Full Category Images" ON public.category_images;
CREATE POLICY "Admin Full Category Images" ON public.category_images
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admin Full Prizes" ON public.prizes;
CREATE POLICY "Admin Full Prizes" ON public.prizes
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admin Full Prize Images" ON public.prize_images;
CREATE POLICY "Admin Full Prize Images" ON public.prize_images
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admin Full Payment Methods" ON public.payment_methods;
CREATE POLICY "Admin Full Payment Methods" ON public.payment_methods
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admin Full Submissions" ON public.ticket_submissions;
CREATE POLICY "Admin Full Submissions" ON public.ticket_submissions
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admin Full Settings" ON public.site_settings;
CREATE POLICY "Admin Full Settings" ON public.site_settings
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
