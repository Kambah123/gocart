-- Media only. All writes must match an expiring grant issued by the server.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('kebbimart-images', 'kebbimart-images', true, 4194304, array['image/jpeg','image/png','image/webp','image/avif']);

create schema kebbimart_media;
revoke all on schema kebbimart_media from public, anon, authenticated;
grant usage on schema kebbimart_media to kebbimart_app, authenticated;
create table kebbimart_media.upload_grants (
  object_path text primary key,
  user_id uuid not null,
  expires_at timestamptz not null default (now() + interval '2 minutes')
);
create index upload_grants_expiry on kebbimart_media.upload_grants(expires_at);
alter table kebbimart_media.upload_grants enable row level security;
revoke all on kebbimart_media.upload_grants from public, anon, authenticated;
grant select, insert, delete on kebbimart_media.upload_grants to kebbimart_app;
grant select on kebbimart_media.upload_grants to authenticated;
create policy server_grants on kebbimart_media.upload_grants for all to kebbimart_app using(true) with check(true);
create policy own_grants on kebbimart_media.upload_grants for select to authenticated using(user_id=(select auth.uid()) and expires_at>now());
create policy kebbimart_image_upload on storage.objects for insert to authenticated with check (
  bucket_id='kebbimart-images'
  and (storage.foldername(name))[1]=(select auth.uid())::text
  and exists (select 1 from kebbimart_media.upload_grants g
    where g.object_path = storage.objects.name and g.user_id=(select auth.uid()) and g.expires_at>now())
);
