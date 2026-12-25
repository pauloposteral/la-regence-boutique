import LabelTable from "@/components/LabelTable";
import { articleBlocks, textRuns, type ArticleBlock } from "@/lib/article";

const Runs = ({ text }: { text: string }) => (
  <>
    {textRuns(text).map((run, index) =>
      run.mark === "bold" ? <strong key={index} className="font-semibold text-brown-dark">{run.text}</strong> : run.mark === "italic" ? <em key={index}>{run.text}</em> : run.text,
    )}
  </>
);

/** What a table is about: the title that comes right before it. */
function titleBefore(blocks: readonly ArticleBlock[], index: number): string {
  const title = blocks.slice(0, index).reverse().find((block) => block.type === "heading");
  return title?.type === "heading" ? title.text : "Tabela do guia";
}

const Block = ({ block, title }: { block: ArticleBlock; title: string }) => {
  switch (block.type) {
    case "table":
      return <LabelTable className="mt-5 lg:mt-7" caption={title} captionHidden head={block.head ?? undefined} rows={block.rows.map((row) => row.map((cell, index) => <Runs key={index} text={cell} />))} />;
    case "steps":
      return (
        <ol className="mt-4 grid gap-3.5 lg:mt-6 lg:gap-5">
          {block.items.map((item, index) => (
            <li key={index} className="grid grid-cols-[2.5rem_1fr] items-baseline gap-3 leading-snug lg:grid-cols-[3.25rem_1fr]">
              <span aria-hidden="true" className="font-display text-[2rem] leading-none text-cherry lg:text-5xl">{index + 1}</span><span><Runs text={item} /></span>
            </li>
          ))}
        </ol>
      );
    case "list":
      return (
        <ul className="mt-3 divide-y divide-cream-500 border-y border-cream-500">
          {block.items.map((item, index) => <li key={index} className="py-3 leading-snug"><Runs text={item} /></li>)}
        </ul>
      );
    case "paragraph":
      return <p className="mt-3"><Runs text={block.text} /></p>;
    case "heading":
      return block.level === 2
        ? <h2 className="mt-9 font-display text-[2rem] leading-tight text-brown-dark first:mt-0 lg:mt-12 lg:text-5xl">{block.text}</h2>
        : <h3 className="mt-7 font-display text-2xl leading-tight text-brown-dark lg:text-3xl">{block.text}</h3>;
  }
};

const ArticleBody = ({ text }: { text: string }) => {
  const blocks = articleBlocks(text);
  return <div className="font-body text-lg leading-relaxed text-brown">{blocks.map((block, index) => <Block key={index} block={block} title={titleBefore(blocks, index)} />)}</div>;
};

export default ArticleBody;
