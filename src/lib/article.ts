/** Pieces of an article written with the marks of the admin editor (##, ###, -, **bold**, *italic*). */
export type ArticleBlock = { type: "heading"; level: 2 | 3; text: string } | { type: "paragraph"; text: string } | { type: "list"; items: string[] };
export interface TextRun { text: string; mark?: "bold" | "italic" }

const HEADING = /^(#{1,3})\s+(.+)$/;
const ITEM = /^[-*]\s+(.+)$/;
const HTML_TAG = /<\/?[a-z][^>]*>/gi;

/**
 * Splits the text of an article into blocks. HTML that an old article may carry loses its tags and keeps its words,
 * so nothing typed in the editor can run on the page.
 */
export function articleBlocks(source: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  let open: "paragraph" | "list" | null = null;
  for (const raw of source.replace(/\r/g, "").replace(HTML_TAG, " ").split("\n")) {
    const line = raw.trim();
    const last = blocks[blocks.length - 1];
    if (!line) { open = null; continue; }
    const heading = line.match(HEADING);
    if (heading) { blocks.push({ type: "heading", level: heading[1].length === 3 ? 3 : 2, text: heading[2] }); open = null; continue; }
    const item = line.match(ITEM);
    if (item) {
      if (open === "list" && last?.type === "list") last.items.push(item[1]);
      else blocks.push({ type: "list", items: [item[1]] });
      open = "list";
      continue;
    }
    if (open === "paragraph" && last?.type === "paragraph") last.text += ` ${line}`;
    else blocks.push({ type: "paragraph", text: line });
    open = "paragraph";
  }
  return blocks;
}

/** @example textRuns("a **b**") // [{ text: "a " }, { text: "b", mark: "bold" }] */
export function textRuns(text: string): TextRun[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map((part): TextRun => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return { text: part.slice(2, -2), mark: "bold" };
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return { text: part.slice(1, -1), mark: "italic" };
    return { text: part };
  });
}
