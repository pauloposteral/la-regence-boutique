import { articleBlocks, textRuns } from "@/lib/article";

const Runs = ({ text }: { text: string }) => (
  <>
    {textRuns(text).map((run, index) =>
      run.mark === "bold" ? <strong key={index} className="font-semibold text-brown-dark">{run.text}</strong> : run.mark === "italic" ? <em key={index}>{run.text}</em> : run.text,
    )}
  </>
);

const ArticleBody = ({ text }: { text: string }) => (
  <div className="font-body text-lg leading-relaxed text-brown">
    {articleBlocks(text).map((block, index) => {
      if (block.type === "list") {
        return (
          <ul key={index} className="mt-3 divide-y divide-cream-500 border-y border-cream-500">
            {block.items.map((item) => <li key={item} className="py-3 leading-snug"><Runs text={item} /></li>)}
          </ul>
        );
      }
      if (block.type === "paragraph") return <p key={index} className="mt-3"><Runs text={block.text} /></p>;
      return block.level === 2
        ? <h2 key={index} className="mt-9 font-display text-[2rem] leading-tight text-brown-dark first:mt-0 lg:text-5xl">{block.text}</h2>
        : <h3 key={index} className="mt-7 font-display text-2xl leading-tight text-brown-dark lg:text-3xl">{block.text}</h3>;
    })}
  </div>
);

export default ArticleBody;
