-- ===== Estadísticas de Initor =====
-- Va en el MISMO proyecto de Supabase que miescuela: solo agrega la tabla initor_eventos.
-- No toca ninguna tabla de miescuela, y el script de miescuela tampoco toca esta.
-- En Supabase: SQL Editor → New query → pega todo esto → Run. Eso es todo:
-- crea la tabla de estadísticas, la de quejas y tu cuenta para entrar al panel (si ya existe, no la toca).
-- Opcional: en Authentication, desactiva "Allow new users to sign up" para que nadie más cree cuentas.
-- Se puede volver a correr sin perder los datos.

create table if not exists public.initor_eventos (
  id          bigint generated always as identity primary key,
  creado      timestamptz not null default now(),
  tipo        text not null check (tipo in ('visita', 'seccion', 'tiempo', 'video', 'clic')),
  pagina      text check (char_length(pagina) <= 80),
  detalle     jsonb not null default '{}'::jsonb check (pg_column_size(detalle) <= 2000),
  visitante   text check (char_length(visitante) <= 64),
  sesion      text check (char_length(sesion) <= 64),
  dispositivo text check (dispositivo in ('celular', 'computadora'))
);
create index if not exists initor_eventos_creado on public.initor_eventos (creado desc);

alter table public.initor_eventos enable row level security;

-- Cualquier visitante puede AGREGAR eventos (sin poder elegir la fecha ni leer nada)
revoke all on public.initor_eventos from anon, authenticated;
grant insert (tipo, pagina, detalle, visitante, sesion, dispositivo) on public.initor_eventos to anon, authenticated;
drop policy if exists "cualquiera registra" on public.initor_eventos;
create policy "cualquiera registra" on public.initor_eventos for insert to anon, authenticated with check (true);

-- Solo tú (tu correo) puedes LEER las estadísticas desde el panel
grant select on public.initor_eventos to authenticated;
drop policy if exists "solo yo leo" on public.initor_eventos;
create policy "solo yo leo" on public.initor_eventos for select to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('C.JH-ez@proton.me'));

-- ===== Quejas (formulario de quejas.html) =====
-- Cualquier visitante puede ENVIAR una queja; solo tú (tu correo) puedes verlas, marcarlas como atendidas o borrarlas desde el panel.
create table if not exists public.initor_quejas (
  id        bigint generated always as identity primary key,
  creado    timestamptz not null default now(),
  nombre    text not null check (char_length(nombre) between 1 and 120),
  correo    text not null check (char_length(correo) between 3 and 200 and correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  tipo      text check (char_length(tipo) <= 120),
  mensaje   text not null check (char_length(mensaje) between 1 and 4000),
  atendida  boolean not null default false
);
create index if not exists initor_quejas_creado on public.initor_quejas (creado desc);

alter table public.initor_quejas enable row level security;

revoke all on public.initor_quejas from anon, authenticated;
grant insert (nombre, correo, tipo, mensaje) on public.initor_quejas to anon, authenticated;
drop policy if exists "cualquiera envia queja" on public.initor_quejas;
create policy "cualquiera envia queja" on public.initor_quejas for insert to anon, authenticated with check (true);

grant select, delete on public.initor_quejas to authenticated;
grant update (atendida) on public.initor_quejas to authenticated;
drop policy if exists "solo yo veo quejas" on public.initor_quejas;
create policy "solo yo veo quejas" on public.initor_quejas for select to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('C.JH-ez@proton.me'));
drop policy if exists "solo yo atiendo quejas" on public.initor_quejas;
create policy "solo yo atiendo quejas" on public.initor_quejas for update to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('C.JH-ez@proton.me'))
  with check (lower(auth.jwt() ->> 'email') = lower('C.JH-ez@proton.me'));
drop policy if exists "solo yo borro quejas" on public.initor_quejas;
create policy "solo yo borro quejas" on public.initor_quejas for delete to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('C.JH-ez@proton.me'));

-- ===== Tu cuenta para entrar al panel =====
-- La primera vez crea tu cuenta (C.JH-ez@proton.me) con una contraseña al azar y te la MUESTRA abajo, en Results.
-- Cópiala y guárdala: no queda escrita en ningún archivo. Si ya existe la cuenta, no la toca.
-- Para ponerle otra contraseña: Authentication → Users → tu correo → «Send password recovery» o cámbiala ahí.
create extension if not exists pgcrypto with schema extensions;
create temporary table if not exists resultado_cuenta (mensaje text) on commit preserve rows;
truncate resultado_cuenta;
do $$
declare
  correo text := lower('C.JH-ez@proton.me');
  contrasena text := translate(encode(extensions.gen_random_bytes(12), 'base64'), '+/=', 'xyz');
  u uuid;
begin
  if exists (select 1 from auth.users where email = correo) then
    update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where email = correo;
    insert into resultado_cuenta values ('Tu cuenta ya existía: tu contraseña no cambió.');
  else
    u := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', u, 'authenticated', 'authenticated', correo,
      extensions.crypt(contrasena, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{"nombre":"Administración Initor"}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u, u::text, jsonb_build_object('sub', u::text, 'email', correo, 'email_verified', true), 'email', now(), now(), now());
    insert into resultado_cuenta values ('Cuenta creada. Correo: ' || correo || ' · Contraseña: ' || contrasena || '  ← cópiala y guárdala');
  end if;
end $$;
select mensaje as "Tu cuenta del panel" from resultado_cuenta;
