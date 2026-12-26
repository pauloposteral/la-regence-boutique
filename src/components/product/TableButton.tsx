import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { hasTablePack, openOnTable, useCamera } from "@/lib/tablePack";

interface TableButtonProps {
  slug: string;
  name: string;
}

/** The pack inside the frame of the camera. */
const PackInView = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="!h-6 !w-6">
    <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
    <path d="M9 6.5h6l.9 11H8.1zM8.8 9.2h6.4" />
  </svg>
);

/** The pack over the table of the customer, by the camera of the phone. It only appears where the phone opens it. */
const TableButton = ({ slug, name }: TableButtonProps) => {
  const camera = useCamera();
  if (!camera || !hasTablePack(slug)) return null;
  return (
    <Button variant="outline" onClick={() => openOnTable(camera, slug, name, () => toast.error("Este celular não abriu a câmera."))} aria-label="Ver o pacote na sua mesa, pela câmera" className="h-11 shrink-0 gap-2 px-4 font-body text-[15px] font-semibold normal-case mid:absolute mid:bottom-0 mid:left-1.5 mid:w-11 mid:px-0">
      <PackInView /> <span className="mid:hidden">Ver na mesa</span>
    </Button>
  );
};

export default TableButton;
