-- Tira do ar as 39 avaliações antigas: vieram de 2 contas, no mesmo horário, todas como "compra verificada".
-- Autorizado pelo Paulo em 25/12/2026. Nada é apagado: elas ficam pendentes no painel.
begin;
update public.avaliacoes set aprovado = false where aprovado and created_at < '2026-12-25';
commit;
-- Desfazer: update public.avaliacoes set aprovado = true where created_at < '2026-12-25';
