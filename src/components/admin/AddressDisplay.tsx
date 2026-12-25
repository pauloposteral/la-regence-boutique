import { maskCep, maskCpf, maskPhone } from "@/lib/masks";

interface AddressProps {
  endereco: unknown;
}

function parseAddress(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "string") return (value as Record<string, unknown> | null) ?? null;
  try { return JSON.parse(value) as Record<string, unknown>; }
  catch (error: unknown) { console.warn("[admin] endereço ilegível", error); return null; }
}

/** Everything the dispatch needs on one card: who receives, contacts, address and the chosen service. */
const AddressDisplay = ({ endereco }: AddressProps) => {
  const address = parseAddress(endereco);
  if (!address) return <span className="text-muted-foreground">Sem endereço</span>;
  const read = (key: string) => (typeof address[key] === "string" ? (address[key] as string) : "");

  const lines = [
    read("destinatario"),
    [read("telefone") && maskPhone(read("telefone")), read("cpf") && `CPF ${maskCpf(read("cpf"))}`, read("email")].filter(Boolean).join(", "),
    [[read("logradouro"), read("numero")].filter(Boolean).join(", "), read("complemento"), read("bairro")].filter(Boolean).join(", "),
    [[read("cidade"), read("estado")].filter(Boolean).join("/"), read("cep") && `CEP ${maskCep(read("cep"))}`].filter(Boolean).join(", "),
    [read("frete_servico") && `Envio: ${read("frete_servico")}`, read("frete_prazo")].filter(Boolean).join(", "),
  ].filter(Boolean);

  return (
    <div className="space-y-0.5 text-sm leading-relaxed">
      {lines.map((line) => <p key={line}>{line}</p>)}
      {!read("cpf") && <p className="text-destructive">Falta o CPF para gerar a etiqueta.</p>}
    </div>
  );
};

export default AddressDisplay;
