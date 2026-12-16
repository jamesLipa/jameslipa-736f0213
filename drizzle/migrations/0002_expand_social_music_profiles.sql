ALTER TABLE public.profiles
  ADD COLUMN bio text,
  ADD COLUMN city text,
  ADD COLUMN hobbies text[] NOT NULL DEFAULT '{}',
  ADD COLUMN music_genres text[] NOT NULL DEFAULT '{}',
  ADD COLUMN looking_for text,
  ADD COLUMN spotify_url text,
  ADD COLUMN apple_music_url text,
  ADD COLUMN youtube_url text,
  ADD COLUMN soundcloud_url text;

COMMENT ON COLUMN public.profiles.hobbies IS 'Up to 8 short hobbies, edited only by the profile owner.';
COMMENT ON COLUMN public.profiles.music_genres IS 'Favorite music genres, edited only by the profile owner.';
COMMENT ON COLUMN public.profiles.spotify_url IS 'Optional public Spotify profile or artist link.';
COMMENT ON COLUMN public.profiles.apple_music_url IS 'Optional public Apple Music profile or artist link.';
COMMENT ON COLUMN public.profiles.youtube_url IS 'Optional public YouTube channel link.';
COMMENT ON COLUMN public.profiles.soundcloud_url IS 'Optional public SoundCloud profile link.';