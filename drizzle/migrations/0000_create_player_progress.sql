CREATE TABLE public.player_progress (
  user_id uuid PRIMARY KEY,
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_progress TO authenticated;
GRANT ALL ON public.player_progress TO service_role;

ALTER TABLE public.player_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players read own progress" ON public.player_progress
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Players create own progress" ON public.player_progress
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Players update own progress" ON public.player_progress
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Players delete own progress" ON public.player_progress
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.touch_player_progress()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER player_progress_touch
BEFORE UPDATE ON public.player_progress
FOR EACH ROW EXECUTE FUNCTION public.touch_player_progress();