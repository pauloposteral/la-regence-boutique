import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, X } from "lucide-react";
import Field from "@/components/checkout/Field";
import { Button } from "@/components/ui/button";
import { choiceRow } from "@/lib/choice";
import { nearbyStreets, searchStreet, segmentFor, typedStreet, type FoundStreet, type StreetSegment } from "@/lib/streetSearch";
import { BRAZIL_STATES, type Address, type UpdateAddress } from "./types";

interface StreetFinderProps {
  prefix: string;
  value: Address;
  onChange: UpdateAddress;
  onClose: () => void;
}

/** The customer is still typing until this much silence. */
const SETTLE_MS = 350;
const GPS = { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 };
/** A looser position knows the city, not the street. */
const STREET_ACCURACY_M = 300;

const locate = () => new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, GPS));
const isDenied = (cause: unknown) => (cause as GeolocationPositionError | null)?.code === 1;

/** For who does not know the CEP: the street and the city, or the position of the phone, find it. */
const StreetFinder = ({ prefix, value, onChange, onClose }: StreetFinderProps) => {
  const [line, setLine] = useState([value.logradouro, value.numero].filter(Boolean).join(", "));
  const [city, setCity] = useState(value.cidade);
  const [state, setState] = useState(value.estado || "SP");
  const [streets, setStreets] = useState<FoundStreet[]>([]);
  const [chosen, setChosen] = useState<FoundStreet | null>(null);
  const [fromMap, setFromMap] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const skipSearch = useRef(false);

  useEffect(() => {
    if (skipSearch.current) { skipSearch.current = false; return; }
    setChosen(null);
    setFromMap(false);
    if (typedStreet(line).street.length < 4 || city.trim().length < 3) { setStreets([]); setNote(""); return; }
    const control = new AbortController();
    const timer = setTimeout(() => {
      setBusy(true);
      searchStreet({ street: line, city, state }, control.signal)
        .then((found) => { setStreets(found); setNote(found.length > 0 ? "" : "Não achamos esta rua. Confira o nome e a cidade."); })
        .catch((cause: unknown) => {
          if (control.signal.aborted) return;
          console.error("[endereço] rua", cause);
          setNote("Não deu para buscar agora. Tente de novo.");
        })
        .finally(() => { if (!control.signal.aborted) setBusy(false); });
    }, SETTLE_MS);
    return () => { clearTimeout(timer); control.abort(); setBusy(false); };
  }, [line, city, state]);

  const findMyStreet = async () => {
    setBusy(true);
    setNote("");
    try {
      const { coords } = await locate();
      const place = await nearbyStreets(coords);
      const names = coords.accuracy <= STREET_ACCURACY_M ? place.ruas : [];
      const answers = await Promise.allSettled(names.map((street) => searchStreet({ street, city: place.cidade, state: place.estado })));
      const found = answers.flatMap((answer) => (answer.status === "fulfilled" ? answer.value.slice(0, 1) : []));
      skipSearch.current = city !== place.cidade || state !== place.estado;
      setCity(place.cidade);
      setState(place.estado);
      setChosen(null);
      setStreets(found.filter((street, i) => found.findIndex((other) => other.logradouro === street.logradouro) === i));
      setFromMap(found.length > 0);
      if (found.length === 0) setNote(`Você está em ${place.cidade}. Escreva a rua.`);
    } catch (cause: unknown) {
      console.warn("[endereço] localização", cause);
      setNote(isDenied(cause) ? "A localização está desligada para este site. Escreva a rua." : "Não deu para localizar agora. Escreva a rua.");
    } finally {
      setBusy(false);
    }
  };

  const number = typedStreet(line).number || value.numero;
  const finish = (street: FoundStreet, segment: StreetSegment) => {
    onChange({ cep: segment.cep, logradouro: street.logradouro, bairro: segment.bairro, cidade: street.cidade, estado: street.estado, numero: number });
    onClose();
  };
  const choose = (street: FoundStreet) => {
    const segment = segmentFor(street, number);
    if (segment) finish(street, segment);
    else setChosen(street);
  };

  const canLocate = "geolocation" in navigator && window.isSecureContext !== false;

  return (
    <div className="rounded-2xl bg-cream-200 p-4">
      <div className="flex items-center justify-between">
        <p className="font-body text-base font-semibold text-brown-dark">Achar pela rua</p>
        <button type="button" onClick={onClose} aria-label="Voltar para o CEP" className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center rounded-full text-brown hover:bg-cream-300"><X className="h-5 w-5" /></button>
      </div>
      {canLocate && (
        <Button type="button" variant="outline" disabled={busy} onClick={() => void findMyStreet()} className="w-full"><LocateFixed /> Usar minha localização</Button>
      )}
      <div className="mt-3 grid grid-cols-[1fr_5rem] gap-3">
        <Field id={`${prefix}-busca-cidade`} label="Cidade" autoComplete="off" value={city} onChange={setCity} />
        <div>
          <label htmlFor={`${prefix}-busca-uf`} className="font-body text-[15px] font-semibold text-brown-dark">UF</label>
          <select id={`${prefix}-busca-uf`} value={state} onChange={(e) => setState(e.target.value)} className="mt-1.5 h-[3.25rem] w-full rounded-md border border-input bg-background px-3 font-body text-base text-foreground">
            {BRAZIL_STATES.map((uf) => <option key={uf}>{uf}</option>)}
          </select>
        </div>
        <Field id={`${prefix}-busca-rua`} label="Rua e número" autoComplete="off" placeholder="Paes Leme 1382" wrapperClassName="col-span-2" value={line} onChange={setLine} />
      </div>
      <div aria-live="polite">
        {busy && <p className="mt-3 flex items-center gap-2 font-body text-[15px] text-brown"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Procurando…</p>}
        {!busy && note && <p className="mt-3 font-body text-[15px] text-brown">{note}</p>}
        {!busy && streets.length > 0 && !chosen && (
          <>
            <p className="mt-4 font-body text-[15px] font-semibold text-brown-dark">{fromMap ? "Você está perto de qual rua?" : "Toque na sua rua"}</p>
            <ul className="mt-2 space-y-2">
              {streets.map((street) => (
                <li key={`${street.logradouro}-${street.cidade}`}>
                  <button type="button" onClick={() => choose(street)} className={choiceRow(false, "min-h-14 w-full px-4 py-2.5 text-left leading-snug")}>
                    <span className="block text-base font-semibold text-brown-dark">{street.logradouro}</span>
                    <span className="text-[15px] text-muted-foreground">{[segmentFor(street, number)?.bairro, `${street.cidade}/${street.estado}`].filter(Boolean).join(", ")}</span>
                  </button>
                </li>
              ))}
            </ul>
            {fromMap && <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-8 items-center font-body text-sm text-muted-foreground underline underline-offset-4">Ruas próximas: © OpenStreetMap</a>}
          </>
        )}
        {!busy && chosen && (
          <>
            <p className="mt-4 font-body text-[15px] font-semibold text-brown-dark">Qual parte da {chosen.logradouro}?</p>
            <ul className="mt-2 space-y-2">
              {chosen.segments.map((segment) => (
                <li key={segment.cep}>
                  <button type="button" onClick={() => finish(chosen, segment)} className={choiceRow(false, "min-h-14 w-full px-4 py-2.5 text-left leading-snug")}>
                    <span className="block text-base font-semibold text-brown-dark">{segment.range || segment.bairro || segment.cep}</span>
                    <span className="text-[15px] text-muted-foreground">{[segment.range ? segment.bairro : "", `CEP ${segment.cep}`].filter(Boolean).join(", ")}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

export default StreetFinder;
