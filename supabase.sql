-- ===== Estadísticas de Initor =====
-- 1. En Supabase: SQL Editor → pega todo esto → cambia TU_CORREO@ejemplo.com por tu correo (abajo) → Run.
-- 2. Authentication → Users → Add user: crea tu cuenta con ese mismo correo y una contraseña.
-- 3. Authentication → Sign In / Providers: desactiva "Allow new users to sign up" (así nadie más crea cuentas).
-- 4. Project Settings → API: copia la URL y la clave "publishable/anon" a js/config.js.
-- Se puede volver a correr sin perder los datos.

create table if not exists public.eventos (
  id          bigint generated always as identity primary key,
  creado      timestamptz not null default now(),
  tipo        text not null check (tipo in ('visita', 'seccion', 'tiempo', 'video', 'clic')),
  pagina      text check (char_length(pagina) <= 80),
  detalle     jsonb not null default '{}'::jsonb check (pg_column_size(detalle) <= 2000),
  visitante   text check (char_length(visitante) <= 64),
  sesion      text check (char_length(sesion) <= 64),
  dispositivo text check (dispositivo in ('celular', 'computadora'))
);
create index if not exists eventos_creado on public.eventos (creado desc);

alter table public.eventos enable row level security;

-- Cualquier visitante puede AGREGAR eventos (sin poder elegir la fecha ni leer nada)
revoke all on public.eventos from anon, authenticated;
grant insert (tipo, pagina, detalle, visitante, sesion, dispositivo) on public.eventos to anon, authenticated;
drop policy if exists "cualquiera registra" on public.eventos;
create policy "cualquiera registra" on public.eventos for insert to anon, authenticated with check (true);

-- Solo tú (tu correo) puedes LEER las estadísticas desde el panel
grant select on public.eventos to authenticated;
drop policy if exists "solo yo leo" on public.eventos;
create policy "solo yo leo" on public.eventos for select to authenticated
  using ((auth.jwt() ->> 'email') = 'TU_CORREO@ejemplo.com');
