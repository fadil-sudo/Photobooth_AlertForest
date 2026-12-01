-- Jalankan di Supabase: SQL Editor > New query > paste > Run
-- 1) Bucket publik bernama "photos" (batas 5 MB per file, hanya gambar)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg'];

-- 2) Izinkan photobooth (anon key) MENGUNGGAH foto baru. Tidak boleh mengubah/menghapus.
drop policy if exists "photobooth upload" on storage.objects;
create policy "photobooth upload" on storage.objects
  for insert to anon with check (bucket_id = 'photos');
-- Membaca foto sudah otomatis publik karena bucket bersifat public.
