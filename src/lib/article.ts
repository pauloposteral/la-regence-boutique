/** Pieces of an article written with the marks of the admin editor (##, ###, -, 1., **bold**, *italic*, | table |). */
export type ArticleBlock =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: string[] }
  | { type: "table"; head: string[] | null; rows: string[][] };
export interface TextRun { text: string; mark?: "bold" | "italic" }

const HEADING = /^(#{1,3})\s+(.+)$/;
const ITEM = /^[-*]\s+(.+)$/;
const STEP = /^\d+[.)]\s+(.+)$/;
const TABLE_LINE = /^\|(.*)\|$/;
/** The line of dashes that some editors put under the head of a table. */
const TABLE_RULE = /^[\s|:-]+$/;
/** "**Espresso:** fina": a name and what it is. */
const NAMED_ITEM = /^\*\*([^*]+?):?\*\*:?\s*(.+)$/;
/** Fewer named items than this read better as a list. */
const NAMED_ITEMS_FOR_TABLE = 3;
/** The house writes its name without the accent, as on the packs; old articles still carry it. */
const OLD_NAME = /La Régence/g;
const HTML_TAG = /<\/?[a-z][^>]*>/gi;

/**
 * Splits the text of an article into blocks. HTML that an old article may carry loses its tags and keeps its words,
 * so nothing typed in the editor can run on the page.
 */
export function articleBlocks(source: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  let open: "paragraph" | "list" | "steps" | "table" | null = null;
  for (const raw of source.replace(/\r/g, "").replace(OLD_NAME, "La Regence").replace(HTML_TAG, " ").split("\n")) {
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
    const step = line.match(STEP);
    if (step) {
      if (open === "steps" && last?.type === "steps") last.items.push(step[1]);
      else blocks.push({ type: "steps", items: [step[1]] });
      open = "steps";
      continue;
    }
    const cells = line.match(TABLE_LINE)?.[1].split("|").map(tidyCell);
    if (cells) {
      if (open !== "table" || last?.type !== "table") blocks.push({ type: "table", head: cells, rows: [] });
      else if (!TABLE_RULE.test(line)) last.rows.push(cells);
      open = "table";
      continue;
    }
    if (open === "paragraph" && last?.type === "paragraph") last.text += ` ${line}`;
    else blocks.push({ type: "paragraph", text: line });
    open = "paragraph";
  }
  return blocks.map(namedListAsTable);
}

/**
 * A number never goes to the next line without its unit, nor a range without its end.
 * @example keepNumbers("4,5 a 5,9") // the three words stay on one line
 */
export function keepNumbers(text: string): string {
  return text.replace(/(\d) (g|kg|ml|litros?|horas?|minutos?|segundos?)\b/g, "$1\u00a0$2").replace(/(\d) a (\d)/g, "$1\u00a0a\u00a0$2").replace(/R\$ (\d)/g, "R$\u00a0$1");
}

/** A cell starts with a capital. */
function tidyCell(cell: string): string {
  const text = keepNumbers(cell.trim());
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A list where every item is a name and its meaning is a table written by hand. */
function namedListAsTable(block: ArticleBlock): ArticleBlock {
  if (block.type !== "list" || block.items.length < NAMED_ITEMS_FOR_TABLE) return block;
  const rows = block.items.map((item) => item.match(NAMED_ITEM));
  return rows.every((row) => row !== null) ? { type: "table", head: null, rows: rows.map((row) => [row![1], row![2]].map(tidyCell)) } : block;
}

/** @example textRuns("a **b**") // [{ text: "a " }, { text: "b", mark: "bold" }] */
export function textRuns(text: string): TextRun[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map((part): TextRun => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return { text: part.slice(2, -2), mark: "bold" };
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return { text: part.slice(1, -1), mark: "italic" };
    return { text: part };
  });
}
