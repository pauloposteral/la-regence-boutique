import { cn } from "@/lib/utils";

/** Shown while a product has no usable photo: the brand emblem instead of a broken picture. */
const PhotoPlaceholder = ({ label, className }: { label: string; className?: string }) => (
  <div role="img" aria-label={`${label}, foto em breve`} className={cn("flex h-full w-full flex-col items-center justify-center gap-2 bg-cream-200 p-3", className)}>
    <img src="/images/logo/la-regence-original-240.webp" alt="" className="w-2/5 max-w-28 opacity-45" loading="lazy" />
    <span className="font-body text-xs text-muted-foreground">Foto em breve</span>
  </div>
);

export default PhotoPlaceholder;
