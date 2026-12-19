-- V2 security: a private storage bucket for barred-list photos.
-- Barred photos have lived in the public `photo-albums` bucket (anyone with the link can open them).
-- V2 reads them from this private bucket through short-lived signed links, generated server-side
-- for managers only. Additive: the public copies stay until release, because V1 still shows them
-- by their public URL. See RELEASE_CHECKLIST.md for the delete step.
--
-- Copy existing photos with: npx tsx --env-file=.env scripts/copy-barred-photos.ts

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('barred-photos', 'barred-photos', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

-- No storage policies: only the service role (server routes) can read or write this bucket.
