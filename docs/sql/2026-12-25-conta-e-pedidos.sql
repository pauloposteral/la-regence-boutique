-- Fecha a escrita direta do cliente em pedidos, assinaturas, pontos e campos internos do perfil,
-- e cria a troca de pontos por cupom. As funções do servidor usam service_role e não mudam.
-- Rodar no banco da loja, como postgres. Pode rodar mais de uma vez.

begin;

-- Quem cria pedido e assinatura é o servidor (create-checkout-payment, stripe-webhook, subscriptions-reconcile).
drop policy if exists "Users can create orders"           on public.pedidos;
drop policy if exists "Users can create order items"      on public.itens_pedido;
drop policy if exists "Users can create subscriptions"    on public.assinaturas;
drop policy if exists "Users can update own subscriptions" on public.assinaturas;
drop policy if exists "Users can redeem points"           on public.pontos_fidelidade;

-- No perfil, o cliente altera só os próprios dados. Nível de fidelidade e código do Stripe ficam com o servidor.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (user_id, full_name, phone, cpf, avatar_url, preferred_roast, preferred_grind) on public.profiles to authenticated;
grant update (full_name, phone, cpf, avatar_url, preferred_roast, preferred_grind)           on public.profiles to authenticated;

-- Avaliação nasce sempre sem aprovação e sem selo; a aprovação é do painel.
drop policy if exists "Users can create reviews" on public.avaliacoes;
create policy "Users can create reviews" on public.avaliacoes for insert to authenticated
  with check (auth.uid() = user_id and aprovado = false and coalesce(compra_verificada, false) = false and resposta_admin is null);

create or replace function public.redeem_points(_pontos integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user     uuid := auth.uid();
  v_desconto numeric;
  v_saldo    integer;
  v_codigo   text;
begin
  if v_user is null then raise exception 'Entre na sua conta para trocar pontos.'; end if;
  v_desconto := case _pontos when 100 then 10 when 250 then 30 when 500 then 70 end;
  if v_desconto is null then raise exception 'Troca inválida.'; end if;

  -- Um pedido por vez por cliente: dois toques seguidos não gastam o mesmo saldo.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user::text, 0));
  select coalesce(sum(pontos), 0) into v_saldo from public.pontos_fidelidade where user_id = v_user;
  if v_saldo < _pontos then raise exception 'Pontos insuficientes.'; end if;

  v_codigo := 'FIDELIDADE' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into public.cupons (codigo, desconto_valor, ativo, usos_restantes, valido_ate)
  values (v_codigo, v_desconto, true, 1, now() + interval '30 days');
  insert into public.pontos_fidelidade (user_id, pontos, tipo, descricao)
  values (v_user, -_pontos, 'resgate', 'Troca de pontos pelo cupom ' || v_codigo);
  return v_codigo;
end;
$$;
revoke all on function public.redeem_points(integer) from public, anon;
grant execute on function public.redeem_points(integer) to authenticated;

commit;
notify pgrst, 'reload schema';
