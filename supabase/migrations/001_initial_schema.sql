-- ============================================================
-- Keepsake MVP — Initial Schema
-- ============================================================

-- Helper function for RLS policies
CREATE OR REPLACE FUNCTION public.get_my_couple_id()
RETURNS uuid AS $$
  SELECT couple_id FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- Tables
-- ============================================================

-- couples (created before profiles FK needs it)
CREATE TABLE public.couples (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- profiles (synced from auth.users via trigger)
CREATE TABLE public.profiles (
  id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      text NOT NULL,
  name       text,
  avatar_url text,
  couple_id  uuid REFERENCES public.couples(id),
  created_at timestamptz DEFAULT now()
);

-- couple_members
CREATE TABLE public.couple_members (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  user_id   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role      text NOT NULL CHECK (role IN ('creator', 'partner')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE (couple_id, user_id)
);

-- memories
CREATE TABLE public.memories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id   uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  author_id   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text,
  date        date DEFAULT CURRENT_DATE,
  photo_paths text[],
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

-- ============================================================
-- Triggers
-- ============================================================

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Max-2 couple members enforcement
CREATE OR REPLACE FUNCTION public.enforce_max_couple_members()
RETURNS trigger AS $$
DECLARE
  member_count int;
BEGIN
  SELECT COUNT(*) INTO member_count
  FROM public.couple_members
  WHERE couple_id = NEW.couple_id;

  IF member_count >= 2 THEN
    RAISE EXCEPTION 'This couple already has 2 members';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER before_couple_member_insert
  BEFORE INSERT ON public.couple_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_max_couple_members();

-- Auto-update updated_at on memories
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_memory_updated
  BEFORE UPDATE ON public.memories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================
-- Row-Level Security
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couple_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY "Users can view own and partner profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR couple_id = public.get_my_couple_id());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid());

-- couples
CREATE POLICY "Users can view own couple"
  ON public.couples FOR SELECT
  USING (id = public.get_my_couple_id());

CREATE POLICY "Authenticated users without a couple can create one"
  ON public.couples FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND public.get_my_couple_id() IS NULL);

-- couple_members
CREATE POLICY "Users can view own couple members"
  ON public.couple_members FOR SELECT
  USING (couple_id = public.get_my_couple_id());

CREATE POLICY "Authenticated users can join a couple"
  ON public.couple_members FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- memories
CREATE POLICY "Users can view couple memories"
  ON public.memories FOR SELECT
  USING (couple_id = public.get_my_couple_id());

CREATE POLICY "Users can insert memories for their couple"
  ON public.memories FOR INSERT
  WITH CHECK (couple_id = public.get_my_couple_id() AND author_id = auth.uid());

CREATE POLICY "Authors can update their memories"
  ON public.memories FOR UPDATE
  USING (author_id = auth.uid());

CREATE POLICY "Authors can delete their memories"
  ON public.memories FOR DELETE
  USING (author_id = auth.uid());

-- ============================================================
-- Storage
-- ============================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('memories', 'memories', false);

CREATE POLICY "Couple members can upload photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'memories'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = public.get_my_couple_id()::text
  );

CREATE POLICY "Couple members can view photos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'memories'
    AND (storage.foldername(name))[1] = public.get_my_couple_id()::text
  );

CREATE POLICY "Authors can delete photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'memories'
    AND auth.uid() = owner
  );

-- ============================================================
-- RPC: Join couple by invite code (bypasses RLS for lookup)
-- ============================================================

CREATE OR REPLACE FUNCTION public.join_couple_by_code(code text)
RETURNS uuid AS $$
DECLARE
  v_couple_id uuid;
  v_member_count int;
BEGIN
  -- Look up couple by invite code (bypasses RLS via SECURITY DEFINER)
  SELECT id INTO v_couple_id FROM public.couples WHERE invite_code = upper(code);
  IF v_couple_id IS NULL THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  -- Check member count
  SELECT COUNT(*) INTO v_member_count FROM public.couple_members WHERE couple_id = v_couple_id;
  IF v_member_count >= 2 THEN
    RAISE EXCEPTION 'This couple already has 2 members';
  END IF;

  -- Add member
  INSERT INTO public.couple_members (couple_id, user_id, role)
  VALUES (v_couple_id, auth.uid(), 'partner');

  -- Update profile
  UPDATE public.profiles SET couple_id = v_couple_id WHERE id = auth.uid();

  RETURN v_couple_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- Realtime
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE public.memories;
