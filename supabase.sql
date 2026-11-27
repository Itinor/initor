-- ===== Estadísticas de Initor =====
-- Va en el MISMO proyecto de Supabase que miescuela: solo agrega la tabla initor_eventos.
-- No toca ninguna tabla de miescuela, y el script de miescuela tampoco toca esta.
-- 1. En Supabase: SQL Editor → pega todo esto → cambia TU_CORREO@ejemplo.com por tu correo (abajo) → Run.
-- 2. Authentication → Users → Add user: crea tu cuenta con ese mismo correo y una contraseña.
-- 3. Authentication → Sign In / Providers: desactiva "Allow new users to sign up" (así nadie más crea cuentas).
-- 4. Project Settings → API: copia la URL y la clave "publishable/anon" a js/config.js.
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
  using ((auth.jwt() ->> 'email') = 'TU_CORREO@ejemplo.com');
