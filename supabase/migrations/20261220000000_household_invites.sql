-- Inviti in famiglia: più account condividono gli stessi dati.
--
-- Solo il titolare (role = 'owner') crea e annulla gli inviti e toglie i membri.
-- Un invito è un codice breve (es. K7P-3QMX), vale 7 giorni e una sola volta.
-- Chi lo usa lascia la sua famiglia ed entra in quella del titolare: se era da solo la sua
-- famiglia vecchia sparisce (l'app ne porta prima i dati nella nuova, dal dispositivo).
--
-- Gli inviti non si leggono dalle tabelle: tutto passa dalle funzioni qui sotto, che
-- controllano chi chiama. Il codice non basta per entrare: serve anche un account, e con le
-- registrazioni chiuse l'indirizzo dell'invitato va prima abilitato su Supabase.

create table diet_app.household_invites (
  code text primary key,
  household_id uuid not null references diet_app.households (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz,
  revoked boolean not null default false
);

create index household_invites_household_id on diet_app.household_invites (household_id);

-- Nessuna regola RLS: dalle API la tabella non si legge né si scrive.
alter table diet_app.household_invites enable row level security;

-- La famiglia di chi chiama (la prima, come ensure_household) e il suo ruolo.
create function diet_app.my_membership(out household_id uuid, out role text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.household_id, m.role from diet_app.household_members m
  where m.user_id = (select auth.uid())
  order by m.created_at
  limit 1;
$$;

-- Come my_membership, ma con errore se chi chiama non è il titolare.
create function diet_app.require_owner() returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  mine record;
begin
  if auth.uid() is null then
    raise exception 'accesso richiesto' using errcode = '42501';
  end if;
  select * into mine from diet_app.my_membership();
  if mine.household_id is null or mine.role <> 'owner' then
    raise exception 'not_owner' using errcode = '42501', hint = 'Solo il titolare della famiglia può farlo.';
  end if;
  return mine.household_id;
end;
$$;

-- Codice come K7P-3QMX: lettere e cifre senza quelle che si confondono (0/O, 1/I).
create function diet_app.new_invite_code() returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := uuid_send(gen_random_uuid());
  result text := '';
begin
  for i in 0..6 loop
    result := result || substr(alphabet, get_byte(bytes, i) % 32 + 1, 1);
    if i = 2 then
      result := result || '-';
    end if;
  end loop;
  return result;
end;
$$;

-- Codice scritto a mano: maiuscolo, senza spazi, con il trattino al suo posto.
create function diet_app.normalize_invite_code(raw text) returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when length(c) = 7 then substr(c, 1, 3) || '-' || substr(c, 4)
    else c
  end
  from (select regexp_replace(upper(coalesce(raw, '')), '[^A-Z0-9]', '', 'g') as c) s;
$$;

-- Titolare ----------------------------------------------------------------------------

create function diet_app.create_invite(out code text, out expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  household uuid := diet_app.require_owner();
begin
  -- un codice già usato (rarissimo) si rigenera
  loop
    begin
      insert into diet_app.household_invites (code, household_id, created_by)
      values (diet_app.new_invite_code(), household, auth.uid())
      returning household_invites.code, household_invites.expires_at into code, expires_at;
      return;
    exception when unique_violation then
      -- riprova con un altro codice
    end;
  end loop;
end;
$$;

-- Gli inviti ancora validi della famiglia.
create function diet_app.list_invites()
returns table (code text, created_at timestamptz, expires_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  household uuid := diet_app.require_owner();
begin
  return query
    select i.code, i.created_at, i.expires_at from diet_app.household_invites i
    where i.household_id = household and not i.revoked and i.used_by is null and i.expires_at > now()
    order by i.created_at desc;
end;
$$;

create function diet_app.revoke_invite(invite_code text) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  household uuid := diet_app.require_owner();
begin
  update diet_app.household_invites set revoked = true
  where code = diet_app.normalize_invite_code(invite_code) and household_id = household;
end;
$$;

create function diet_app.remove_member(member uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  household uuid := diet_app.require_owner();
begin
  if member = auth.uid() then
    raise exception 'cannot_remove_self' using errcode = '42501', hint = 'Il titolare non può togliersi dalla famiglia.';
  end if;
  delete from diet_app.household_members where household_id = household and user_id = member;
end;
$$;

-- Membri ------------------------------------------------------------------------------

-- Chi fa parte della famiglia: tutti i membri la vedono.
create function diet_app.household_members_list()
returns table (user_id uuid, email text, role text, joined_at timestamptz, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, u.email::text, m.role, m.created_at, m.user_id = (select auth.uid())
  from diet_app.household_members m
  join auth.users u on u.id = m.user_id
  where m.household_id = (select household_id from diet_app.my_membership())
  order by m.role = 'owner' desc, m.created_at;
$$;

-- Un membro esce: al prossimo avvio l'app gli crea una famiglia nuova, vuota.
create function diet_app.leave_household() returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  mine record;
begin
  select * into mine from diet_app.my_membership();
  if mine.household_id is null then
    return;
  end if;
  if mine.role = 'owner' then
    raise exception 'owner_cannot_leave' using errcode = '42501', hint = 'Il titolare non può uscire dalla sua famiglia.';
  end if;
  delete from diet_app.household_members where household_id = mine.household_id and user_id = auth.uid();
end;
$$;

-- Invitato ----------------------------------------------------------------------------

-- Cosa succederebbe usando il codice, senza usarlo: per la pagina "Unisciti".
--   status: ok | unknown | expired | used | already_member | owner_with_members
create function diet_app.invite_info(invite_code text) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  invite diet_app.household_invites;
  owner_email text;
  members integer;
  status text;
begin
  if me is null then
    raise exception 'accesso richiesto' using errcode = '42501';
  end if;
  select * into invite from diet_app.household_invites where code = diet_app.normalize_invite_code(invite_code);
  if not found then
    return jsonb_build_object('status', 'unknown');
  end if;
  select u.email::text into owner_email from diet_app.household_members m join auth.users u on u.id = m.user_id
  where m.household_id = invite.household_id and m.role = 'owner' order by m.created_at limit 1;
  select count(*) into members from diet_app.household_members where household_id = invite.household_id;

  status := case
    when exists (select 1 from diet_app.household_members where household_id = invite.household_id and user_id = me) then 'already_member'
    when invite.revoked or invite.used_by is not null then 'used'
    when invite.expires_at <= now() then 'expired'
    when exists (
      select 1 from diet_app.household_members mine
      where mine.user_id = me and mine.role = 'owner'
        and exists (select 1 from diet_app.household_members other where other.household_id = mine.household_id and other.user_id <> me)
    ) then 'owner_with_members'
    else 'ok'
  end;
  return jsonb_build_object('status', status, 'owner_email', owner_email, 'members', members);
end;
$$;

-- Entra nella famiglia dell'invito e lascia le altre (eliminando quelle rimaste vuote).
create function diet_app.join_household(invite_code text) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  invite diet_app.household_invites;
  old record;
begin
  if me is null then
    raise exception 'accesso richiesto' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  select * into invite from diet_app.household_invites where code = diet_app.normalize_invite_code(invite_code) for update;
  if not found then
    raise exception 'invite_unknown' using errcode = 'P0002', hint = 'Codice non valido.';
  end if;
  if exists (select 1 from diet_app.household_members where household_id = invite.household_id and user_id = me) then
    raise exception 'already_member' using errcode = '23505', hint = 'Fai già parte di questa famiglia.';
  end if;
  if invite.revoked or invite.used_by is not null then
    raise exception 'invite_used' using errcode = '22023', hint = 'Questo invito è già stato usato o annullato.';
  end if;
  if invite.expires_at <= now() then
    raise exception 'invite_expired' using errcode = '22023', hint = 'Questo invito è scaduto.';
  end if;

  for old in select household_id, role from diet_app.household_members where user_id = me loop
    if old.role = 'owner' and exists (select 1 from diet_app.household_members where household_id = old.household_id and user_id <> me) then
      raise exception 'owner_with_members' using errcode = '42501', hint = 'Sei titolare di una famiglia con altri membri.';
    end if;
  end loop;

  for old in delete from diet_app.household_members where user_id = me returning household_id loop
    delete from diet_app.households h
    where h.id = old.household_id and not exists (select 1 from diet_app.household_members m where m.household_id = h.id);
  end loop;

  insert into diet_app.household_members (household_id, user_id, role) values (invite.household_id, me, 'member');
  update diet_app.household_invites set used_by = me, used_at = now() where code = invite.code;
  return invite.household_id;
end;
$$;

-- Permessi --------------------------------------------------------------------------------

revoke all on diet_app.household_invites from public, anon, authenticated;
grant all on diet_app.household_invites to service_role;

do $$
declare
  f text;
begin
  foreach f in array array[
    'my_membership()', 'require_owner()', 'new_invite_code()', 'normalize_invite_code(text)'
  ] loop
    execute format('revoke execute on function diet_app.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'create_invite()', 'list_invites()', 'revoke_invite(text)', 'remove_member(uuid)',
    'household_members_list()', 'leave_household()', 'invite_info(text)', 'join_household(text)'
  ] loop
    execute format('revoke execute on function diet_app.%s from public, anon', f);
    execute format('grant execute on function diet_app.%s to authenticated', f);
  end loop;
end;
$$;

grant execute on all functions in schema diet_app to service_role;
