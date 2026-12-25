import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PanelMessage, { PanelLoading } from "./PanelMessage";

async function loadAddresses(userId: string) {
  const { data, error } = await supabase.from("enderecos").select("*").eq("user_id", userId).order("principal", { ascending: false });
  if (error) throw error;
  return data;
}

const AddressesPanel = ({ userId }: { userId: string }) => {
  const { data: addresses = [], isLoading, isError } = useQuery({ queryKey: ["enderecos", userId], queryFn: () => loadAddresses(userId) });

  if (isLoading) return <PanelLoading />;
  if (isError) return <PanelMessage title="Seus endereços não carregaram" text="Confira a internet e abra esta página de novo." />;
  if (addresses.length === 0) return <PanelMessage title="Nenhum endereço salvo" text="O endereço da sua próxima compra fica guardado aqui." />;

  return (
    <ul className="max-w-2xl divide-y divide-cream-500">
      {addresses.map((address) => (
        <li key={address.id} className="py-5 font-body text-base leading-snug text-brown">
          <h2 className="font-display text-2xl text-brown-dark lg:text-3xl">{address.apelido || "Endereço"}</h2>
          <p className="mt-1">{address.logradouro}, {address.numero}{address.complemento ? `, ${address.complemento}` : ""}</p>
          <p>{address.bairro}, {address.cidade}/{address.estado}, CEP {address.cep}</p>
          {address.principal && <p className="mt-1 text-[15px] text-muted-foreground">Endereço principal</p>}
        </li>
      ))}
    </ul>
  );
};

export default AddressesPanel;
