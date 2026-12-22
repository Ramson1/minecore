-- 20261220001300_storage.sql
-- Storage buckets and object policies for uploads.
-- Source: docs/ARCHITECTURE.md section 11.
-- Applied on hosted Supabase where the `storage` schema exists. The guarded
-- block keeps plain `psql` / CLI shadow databases usable.

do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage')
     and to_regclass('storage.buckets') is not null
     and to_regclass('storage.objects') is not null then

    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values
      ('machine-images', 'machine-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif']),
      ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp']),
      ('deposit-proofs', 'deposit-proofs', false, 10485760, array['image/jpeg','image/png','application/pdf']),
      ('ticket-attachments', 'ticket-attachments', false, 10485760, array['image/jpeg','image/png','application/pdf'])
    on conflict (id) do nothing;

    -- machine-images: public read, staff write, staff delete.
    execute 'drop policy if exists machine_images_read on storage.objects';
    execute $p$
      create policy machine_images_read on storage.objects
        for select to public
        using (bucket_id = 'machine-images')
    $p$;

    execute 'drop policy if exists machine_images_write on storage.objects';
    execute $p$
      create policy machine_images_write on storage.objects
        for insert to authenticated
        with check (bucket_id = 'machine-images' and app_private.has_permission('machines.manage'))
    $p$;

    execute 'drop policy if exists machine_images_update on storage.objects';
    execute $p$
      create policy machine_images_update on storage.objects
        for update to authenticated
        using (bucket_id = 'machine-images' and app_private.has_permission('machines.manage'))
        with check (bucket_id = 'machine-images' and app_private.has_permission('machines.manage'))
    $p$;

    execute 'drop policy if exists machine_images_delete on storage.objects';
    execute $p$
      create policy machine_images_delete on storage.objects
        for delete to authenticated
        using (bucket_id = 'machine-images' and app_private.has_permission('machines.manage'))
    $p$;

    -- avatars: public read, owner folder write/update/delete.
    execute 'drop policy if exists avatars_read on storage.objects';
    execute $p$
      create policy avatars_read on storage.objects
        for select to public
        using (bucket_id = 'avatars')
    $p$;

    execute 'drop policy if exists avatars_write on storage.objects';
    execute $p$
      create policy avatars_write on storage.objects
        for insert to authenticated
        with check (
          bucket_id = 'avatars'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $p$;

    execute 'drop policy if exists avatars_update on storage.objects';
    execute $p$
      create policy avatars_update on storage.objects
        for update to authenticated
        using (
          bucket_id = 'avatars'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
        with check (
          bucket_id = 'avatars'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $p$;

    execute 'drop policy if exists avatars_delete on storage.objects';
    execute $p$
      create policy avatars_delete on storage.objects
        for delete to authenticated
        using (
          bucket_id = 'avatars'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $p$;

    -- deposit-proofs: private. Owner uploads + reads own; staff with
    -- deposits.view read proofs for customers in their own book.
    execute 'drop policy if exists deposit_proofs_owner_read on storage.objects';
    execute $p$
      create policy deposit_proofs_owner_read on storage.objects
        for select to authenticated
        using (
          bucket_id = 'deposit-proofs'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $p$;

    execute 'drop policy if exists deposit_proofs_staff_read on storage.objects';
    execute $p$
      create policy deposit_proofs_staff_read on storage.objects
        for select to authenticated
        using (
          bucket_id = 'deposit-proofs'
          and app_private.has_permission('deposits.view')
          and app_private.manages_customer(((storage.foldername(name))[1])::uuid)
        )
    $p$;

    execute 'drop policy if exists deposit_proofs_owner_write on storage.objects';
    execute $p$
      create policy deposit_proofs_owner_write on storage.objects
        for insert to authenticated
        with check (
          bucket_id = 'deposit-proofs'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $p$;

    execute 'drop policy if exists deposit_proofs_owner_update on storage.objects';
    execute $p$
      create policy deposit_proofs_owner_update on storage.objects
        for update to authenticated
        using (
          bucket_id = 'deposit-proofs'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
        with check (
          bucket_id = 'deposit-proofs'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $p$;

    execute 'drop policy if exists deposit_proofs_owner_delete on storage.objects';
    execute $p$
      create policy deposit_proofs_owner_delete on storage.objects
        for delete to authenticated
        using (
          bucket_id = 'deposit-proofs'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $p$;

    -- ticket-attachments: private. Owner folder uploads; owner + staff
    -- handling that customer's ticket read.
    execute 'drop policy if exists ticket_attachments_read on storage.objects';
    execute $p$
      create policy ticket_attachments_read on storage.objects
        for select to authenticated
        using (
          bucket_id = 'ticket-attachments'
          and app_private.can_access_customer(((storage.foldername(name))[1])::uuid)
        )
    $p$;

    execute 'drop policy if exists ticket_attachments_write on storage.objects';
    execute $p$
      create policy ticket_attachments_write on storage.objects
        for insert to authenticated
        with check (
          bucket_id = 'ticket-attachments'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $p$;

    execute 'drop policy if exists ticket_attachments_delete on storage.objects';
    execute $p$
      create policy ticket_attachments_delete on storage.objects
        for delete to authenticated
        using (
          bucket_id = 'ticket-attachments'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $p$;
  else
    raise notice 'storage schema not present - skipping storage buckets and policies';
  end if;
end;
$$;
