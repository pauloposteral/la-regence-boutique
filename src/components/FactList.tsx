import type { ReactNode } from "react";

/** Name and value, one pair per line. Pairs without a value are left out. */
const FactList = ({ facts }: { facts: readonly (readonly [string, ReactNode])[] }) => (
  <dl className="divide-y divide-cream-500 border-y border-cream-500">
    {facts.filter(([, value]) => value).map(([label, value]) => (
      <div key={label} className="flex justify-between gap-6 py-3 font-body text-base leading-snug">
        <dt className="shrink-0 text-muted-foreground">{label}</dt>
        <dd className="min-w-0 text-right font-medium text-brown-dark">{value}</dd>
      </div>
    ))}
  </dl>
);

export default FactList;
