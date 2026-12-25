import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface Props {
  produtoId: string;
}

const SENSORY_LABELS = [
  { key: "aroma", label: "Aroma" },
  { key: "sabor", label: "Sabor" },
  { key: "finalizacao", label: "Finalização" },
] as const;

const STARS = [1, 2, 3, 4, 5] as const;

const Stars = ({ value, className = "h-4 w-4" }: { value: number; className?: string }) => (
  <span role="img" aria-label={`${value} de 5`} className="flex gap-0.5">
    {STARS.map((n) => <Star key={n} aria-hidden="true" className={`${className} ${n <= value ? "fill-gold text-gold-dark" : "text-cream-600"}`} />)}
  </span>
);

const StarField = ({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) => (
  <fieldset className="flex flex-wrap items-center justify-between gap-x-4">
    <legend className="float-left font-body text-base text-brown-dark">{label}</legend>
    <span className="-mr-2 flex">
      {STARS.map((n) => (
        <button key={n} type="button" aria-label={`${label}: ${n} de 5`} aria-pressed={n === value} onClick={() => onChange(n)} className="flex h-11 w-11 items-center justify-center rounded-full">
          <Star className={`h-6 w-6 transition-colors ${n <= value ? "fill-gold text-gold-dark" : "text-cream-600"}`} aria-hidden="true" />
        </button>
      ))}
    </span>
  </fieldset>
);

const ProductReviews = ({ produtoId }: Props) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [nota, setNota] = useState(5);
  const [titulo, setTitulo] = useState("");
  const [comentario, setComentario] = useState("");
  const [aroma, setAroma] = useState(5);
  const [sabor, setSabor] = useState(5);
  const [finalizacao, setFinalizacao] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", produtoId],
    queryFn: async () => {
      const { data } = await supabase
        .from("avaliacoes")
        .select("*")
        .eq("produto_id", produtoId)
        .eq("aprovado", true)
        .order("created_at", { ascending: false });
      return data || [];
    },
  });

  const avgRating = reviews.length > 0 ? reviews.reduce((a, r) => a + r.nota, 0) / reviews.length : 0;

  // Star breakdown
  const breakdown = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.nota === star).length;
    return { star, count, pct: reviews.length > 0 ? (count / reviews.length) * 100 : 0 };
  });

  const stripUnsafe = (s: string) =>
    s.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001F\u007F]/g, "").trim();

  const submit = async () => {
    if (!user) { toast.error("Faça login para avaliar"); return; }
    const cleanTitulo = stripUnsafe(titulo).slice(0, 100);
    const cleanComentario = stripUnsafe(comentario).slice(0, 1000);
    setSubmitting(true);
    const { error } = await supabase.from("avaliacoes").insert({
      produto_id: produtoId,
      user_id: user.id,
      nota,
      titulo: cleanTitulo || null,
      comentario: cleanComentario || null,
      aroma,
      sabor,
      finalizacao,
    });

    setSubmitting(false);
    if (error) {
      toast.error("Erro ao enviar avaliação");
    } else {
      toast.success("Avaliação enviada! Será publicada após aprovação.");
      setComentario("");
      setTitulo("");
      setShowForm(false);
      qc.invalidateQueries({ queryKey: ["reviews", produtoId] });
    }
  };

  return (
    <div className="border-t border-cream-500 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl text-brown-dark lg:text-4xl">Avaliações</h2>
          {reviews.length > 0 && (
            <p className="mt-1.5 flex items-center gap-2 font-body text-base text-brown">
              <Stars value={Math.round(avgRating)} /> {avgRating.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5, {reviews.length} {reviews.length === 1 ? "avaliação" : "avaliações"}
            </p>
          )}
        </div>
        {user && !showForm && <Button variant="outline" onClick={() => setShowForm(true)}>Avaliar este café</Button>}
      </div>

      {reviews.length > 0 && (
        <dl className="mt-5 space-y-2">
          {breakdown.map(({ star, count, pct }) => (
            <div key={star} className="grid grid-cols-[5.5rem_1fr_1.5rem] items-center gap-3 font-body text-[15px] text-brown">
              <dt>{star} {star === 1 ? "estrela" : "estrelas"}</dt>
              <dd aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-cream-500"><span className="block h-full rounded-full bg-gold-ink" style={{ width: `${pct}%` }} /></dd>
              <dd className="text-right tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
      )}

      {showForm && (
        <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="mt-6 space-y-4 rounded-xl border border-cream-500 bg-card p-4 sm:p-6">
          <div className="divide-y divide-cream-400">
            <StarField label="Nota geral" value={nota} onChange={setNota} />
            {SENSORY_LABELS.map(({ key, label }) => (
              <StarField key={key} label={label} value={key === "aroma" ? aroma : key === "sabor" ? sabor : finalizacao} onChange={key === "aroma" ? setAroma : key === "sabor" ? setSabor : setFinalizacao} />
            ))}
          </div>
          <div>
            <label htmlFor="avaliacao-titulo" className="mb-1.5 block font-body text-[15px] font-semibold text-brown-dark">Título, se quiser</label>
            <Input id="avaliacao-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={100} className="h-12 text-base md:text-base" />
          </div>
          <div>
            <label htmlFor="avaliacao-texto" className="mb-1.5 block font-body text-[15px] font-semibold text-brown-dark">Conte como foi, se quiser</label>
            <Textarea id="avaliacao-texto" value={comentario} onChange={(e) => setComentario(e.target.value)} className="text-base md:text-base" rows={3} maxLength={1000} />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" disabled={submitting}>{submitting ? "Enviando…" : "Enviar avaliação"}</Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancelar</Button>
          </div>
        </form>
      )}

      {reviews.length === 0 && !showForm ? (
        <p className="mt-2 font-body text-base text-brown">
          {user ? "Ninguém avaliou ainda. A sua pode ser a primeira." : <>Ninguém avaliou ainda. Já tomou? <Link to="/auth" className="font-semibold text-gold-ink underline underline-offset-4">Entre para avaliar</Link>.</>}
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-cream-500">
          {reviews.map((review) => (
            <li key={review.id} className="py-5 font-body">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <Stars value={review.nota} /> {new Date(review.created_at).toLocaleDateString("pt-BR")}{review.compra_verificada && <span className="font-semibold text-gold-ink">Compra verificada</span>}
              </p>
              {review.titulo && <h3 className="mt-2 font-body text-base font-semibold text-brown-dark lg:text-lg">{review.titulo}</h3>}
              {review.comentario && <p className="mt-1 text-base leading-relaxed text-brown">{review.comentario}</p>}
              {(review.aroma || review.sabor || review.finalizacao) && (
                <p className="mt-2 text-sm text-muted-foreground">{[review.aroma && `Aroma ${review.aroma} de 5`, review.sabor && `sabor ${review.sabor} de 5`, review.finalizacao && `finalização ${review.finalizacao} de 5`].filter(Boolean).join(", ")}</p>
              )}
              {review.resposta_admin && <p className="mt-3 border-l-2 border-gold pl-4 text-base leading-relaxed text-brown"><strong className="block text-sm font-semibold text-gold-ink">Resposta da La Regence</strong>{review.resposta_admin}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ProductReviews;
