-- Tope diario de mensajes con IA. 'quien' es un hash que cambia cada día, sin IP ni usuario. 'total' cuenta a todos.
create table public.demo_telegram_uso (quien text primary key, dia date not null, n int not null);
alter table public.demo_telegram_uso enable row level security;
revoke all on public.demo_telegram_uso from anon, authenticated;
grant all on public.demo_telegram_uso to service_role;
create function public.demo_telegram_turno(p_quien text, p_tope int, p_total int) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare v int; hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
  insert into public.demo_telegram_uso as u values (p_quien, hoy, 1)
    on conflict (quien) do update set n = case when u.dia = hoy then u.n + 1 else 1 end, dia = hoy returning n into v;
  if v > p_tope then return false; end if;
  insert into public.demo_telegram_uso as u values ('total', hoy, 1)
    on conflict (quien) do update set n = case when u.dia = hoy then u.n + 1 else 1 end, dia = hoy returning n into v;
  return v <= p_total;
end $$;
revoke all on function public.demo_telegram_turno(text, int, int) from public, anon, authenticated;
grant execute on function public.demo_telegram_turno(text, int, int) to service_role;
