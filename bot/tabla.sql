-- Guarda solo el idioma y la industria de cada chat ('chat:<id>'), las opciones del pedido a medio hacer ('pedido:<id>') y el tope diario de avisos ('canal'). Sin mensajes ni datos personales.
create table public.demo_telegram (id text primary key, dato jsonb not null, visto_en timestamptz not null default now());
alter table public.demo_telegram enable row level security;
revoke all on public.demo_telegram from anon, authenticated;
grant all on public.demo_telegram to service_role;
