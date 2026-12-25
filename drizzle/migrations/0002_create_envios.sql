create table if not exists public.envios (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid unique references public.pedidos(id) on delete restrict,
  ciclo_id uuid unique references public.assinatura_ciclos(id) on delete restrict,
  status text not null default 'comprando' check (status in ('comprando','pagando','conferir','paga','gerada','postada','falhou')),
  servico text,
  me_order_id text unique,
  custo numeric(10,2),
  etiqueta_url text,
  codigo_rastreio text,
  erro text,
  criado_por text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint envios_um_destino check (num_nonnulls(pedido_id, ciclo_id) = 1)
);
comment on table public.envios is 'Etiqueta de envio comprada no Melhor Envio para um pedido ou um mês do Clube. Gravada só pela função pdv-loja.';
alter table public.envios enable row level security;
revoke all on public.envios from anon, authenticated;
grant select on public.envios to authenticated;
grant all on public.envios to service_role;
drop policy if exists "Admins can view shipments" on public.envios;
create policy "Admins can view shipments" on public.envios for select to authenticated using (public.has_role(auth.uid(), 'admin'));
