ALTER TABLE public.profiles
  ADD COLUMN is_discoverable boolean NOT NULL DEFAULT false,
  ADD COLUMN incognito_mode boolean NOT NULL DEFAULT false;

CREATE TABLE public.community_profile_cards (
  id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name text,
  artist_name text,
  bio text,
  city text,
  hobbies text[] NOT NULL DEFAULT '{}',
  music_genres text[] NOT NULL DEFAULT '{}',
  looking_for text,
  instagram text,
  avatar_url text,
  spotify_url text,
  apple_music_url text,
  youtube_url text,
  soundcloud_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_profile_cards TO authenticated;
GRANT ALL ON public.community_profile_cards TO service_role;

CREATE TABLE public.profile_interactions (
  actor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('like', 'pass')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actor_id, target_id),
  CHECK (actor_id <> target_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile_interactions TO authenticated;
GRANT ALL ON public.profile_interactions TO service_role;
CREATE INDEX profile_interactions_target_idx ON public.profile_interactions (target_id);

CREATE OR REPLACE FUNCTION public.can_view_community_profile(viewer uuid, profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT viewer IS NOT NULL
    AND viewer = auth.uid()
    AND (
      viewer = profile_id
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = profile_id
          AND p.is_discoverable
          AND (
            NOT p.incognito_mode
            OR EXISTS (
              SELECT 1 FROM public.profile_interactions i
              WHERE i.actor_id = p.id AND i.target_id = viewer AND i.kind = 'like'
            )
          )
      )
    );
$$;
REVOKE EXECUTE ON FUNCTION public.can_view_community_profile(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_view_community_profile(uuid, uuid) TO authenticated, service_role;

ALTER TABLE public.community_profile_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read visible community cards"
ON public.community_profile_cards FOR SELECT TO authenticated
USING (public.can_view_community_profile((select auth.uid()), id));
CREATE POLICY "Members create own community card"
ON public.community_profile_cards FOR INSERT TO authenticated
WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Members update own community card"
ON public.community_profile_cards FOR UPDATE TO authenticated
USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Members delete own community card"
ON public.community_profile_cards FOR DELETE TO authenticated
USING (id = (select auth.uid()));

ALTER TABLE public.profile_interactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own sent and received interactions"
ON public.profile_interactions FOR SELECT TO authenticated
USING (actor_id = (select auth.uid()) OR target_id = (select auth.uid()));
CREATE POLICY "Members create own interactions"
ON public.profile_interactions FOR INSERT TO authenticated
WITH CHECK (actor_id = (select auth.uid()) AND target_id <> (select auth.uid()));
CREATE POLICY "Members update own interactions"
ON public.profile_interactions FOR UPDATE TO authenticated
USING (actor_id = (select auth.uid())) WITH CHECK (actor_id = (select auth.uid()) AND target_id <> (select auth.uid()));
CREATE POLICY "Members delete own interactions"
ON public.profile_interactions FOR DELETE TO authenticated
USING (actor_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.sync_community_profile_card()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_discoverable THEN
    INSERT INTO public.community_profile_cards (
      id, display_name, artist_name, bio, city, hobbies, music_genres, looking_for,
      instagram, avatar_url, spotify_url, apple_music_url, youtube_url, soundcloud_url, updated_at
    ) VALUES (
      NEW.id, NEW.display_name, NEW.artist_name, NEW.bio, NEW.city, NEW.hobbies, NEW.music_genres,
      NEW.looking_for, NEW.instagram, NEW.avatar_url, NEW.spotify_url, NEW.apple_music_url,
      NEW.youtube_url, NEW.soundcloud_url, now()
    )
    ON CONFLICT (id) DO UPDATE SET
      display_name = EXCLUDED.display_name, artist_name = EXCLUDED.artist_name, bio = EXCLUDED.bio,
      city = EXCLUDED.city, hobbies = EXCLUDED.hobbies, music_genres = EXCLUDED.music_genres,
      looking_for = EXCLUDED.looking_for, instagram = EXCLUDED.instagram, avatar_url = EXCLUDED.avatar_url,
      spotify_url = EXCLUDED.spotify_url, apple_music_url = EXCLUDED.apple_music_url,
      youtube_url = EXCLUDED.youtube_url, soundcloud_url = EXCLUDED.soundcloud_url, updated_at = now();
  ELSE
    DELETE FROM public.community_profile_cards WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER sync_community_profile_card_trigger
AFTER INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.sync_community_profile_card();

CREATE POLICY "Members read avatars visible to them"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'avatars'
  AND public.can_view_community_profile((select auth.uid()), ((storage.foldername(name))[1])::uuid)
);