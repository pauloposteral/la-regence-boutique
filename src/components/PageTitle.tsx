import type { ReactNode } from "react";

/** Opening of a page without a photo: what it is and one sentence. */
const PageTitle = ({ title, children }: { title: string; children?: ReactNode }) => (
  <header>
    <h1 className="type-page text-plum max-lg:!text-[2.25rem]">{title}</h1>
    {children && <p className="mt-1 max-w-[46ch] font-body text-base lg:text-lg leading-snug text-brown lg:mt-5 lg:text-xl">{children}</p>}
  </header>
);

export default PageTitle;
