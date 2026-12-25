/** ["Mel", "Baunilha", "Caramelo"] → "mel, baunilha e caramelo" */
export function listNotes(notes: readonly string[]): string {
  const words = notes.map((note) => note.toLocaleLowerCase("pt-BR"));
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} e ${words[words.length - 1]}`;
}
