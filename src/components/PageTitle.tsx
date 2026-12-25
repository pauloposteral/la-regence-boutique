import type { ReactNode } from "react";

/** Opening of a page without a photo: what it is and one sentence. */
const PageTitle = ({ title, children }: { title: string; children?: ReactNode }) => (
  <header>
    <h1 className="font-display text-[2.75rem] leading-none text-brown-dark lg:text-7xl">{title}</h1>
    {children && <p className="mt-3 max-w-[46ch] font-body text-lg leading-snug text-brown lg:mt-5 lg:text-xl">{children}</p>}
  </header>
);

export default PageTitle;
