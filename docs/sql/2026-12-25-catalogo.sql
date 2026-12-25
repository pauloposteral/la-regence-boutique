-- Catálogo da loja em dezembro de 2026: LR Mel 500 g (R$ 79,90) e LR Caramelo 250 g (R$ 44,90).
-- Rodar no banco da loja, como postgres. Pode rodar mais de uma vez: o resultado é o mesmo.
-- ANTES DE RODAR: preencher as duas quantidades com o que existe de verdade na prateleira.

begin;

do $$
declare
  v_estoque_mel      integer := null;  -- pacotes de 500 g
  v_estoque_caramelo integer := null;  -- pacotes de 250 g
  v_cafes    uuid;
  v_mel      uuid;
  v_caramelo uuid;
begin
  if v_estoque_mel is null or v_estoque_caramelo is null then
    raise exception 'Preencha o estoque do Mel e do Caramelo antes de rodar.';
  end if;

  select id into strict v_cafes from public.categorias where slug = 'cafes-especiais';

  update public.produtos
     set nome = 'LR Mel 500 g', preco = 79.90, preco_promocional = null,
         estoque = v_estoque_mel, peso_padrao = 500, destaque = true, ativo = true
   where slug = 'lr-mel-500g'
   returning id into strict v_mel;

  -- Só o que está impresso no pacote. Notas, fazenda e pontuação entram quando forem confirmadas.
  insert into public.produtos (categoria_id, nome, slug, descricao, tipo_torra, preco, preco_promocional, estoque, peso_padrao, destaque, ativo)
  values (v_cafes, 'LR Caramelo 250 g', 'lr-caramelo-250g',
          'Microlote 100% arábica, de origem única e torra média, da torrefação La Regence.',
          'media', 44.90, null, v_estoque_caramelo, 250, true, true)
  on conflict (slug) do update
     set nome = excluded.nome, preco = excluded.preco, preco_promocional = null,
         estoque = excluded.estoque, peso_padrao = excluded.peso_padrao, destaque = true, ativo = true
  returning id into v_caramelo;

  update public.variantes set preco = 79.90, estoque = v_estoque_mel, ativo = true where produto_id = v_mel and peso = 500;
  update public.variantes set preco = 44.90, estoque = v_estoque_caramelo, ativo = true where produto_id = v_caramelo and peso = 250;

  insert into public.variantes (produto_id, moagem, peso, preco, estoque)
  select item.produto_id, g.moagem, item.peso, item.preco, item.estoque
    from (values (v_mel, 500, 79.90, v_estoque_mel), (v_caramelo, 250, 44.90, v_estoque_caramelo)) as item(produto_id, peso, preco, estoque)
   cross join unnest(enum_range(null::public.tipo_moagem)) as g(moagem)
   where not exists (select 1 from public.variantes v where v.produto_id = item.produto_id and v.moagem = g.moagem and v.peso = item.peso);

  -- O restante sai da vitrine e continua no cadastro: esgotado no LR PDV ou ainda sem foto.
  update public.produtos set ativo = false where id not in (v_mel, v_caramelo) and ativo;
end $$;

-- Conferência: devem aparecer só os dois cafés, com 5 moagens cada.
select p.nome, p.preco, p.preco_promocional, p.estoque, count(v.id) as moagens, min(v.preco) as menor, max(v.preco) as maior
  from public.produtos p left join public.variantes v on v.produto_id = p.id and v.ativo
 where p.ativo group by p.id order by p.nome;

commit;

-- Desfazer: update public.produtos set ativo = true;
--           update public.produtos set ativo = false where slug = 'lr-caramelo-250g';
--           update public.produtos set preco_promocional = 69.90, estoque = 0 where slug = 'lr-mel-500g';
