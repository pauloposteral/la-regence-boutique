type HttpFailure = { context?: { status?: number; json?: () => Promise<unknown> } } | null | undefined;

/** Body of an error answered by a function of the server (`functions.invoke` hides it inside `context`). */
export async function errorBody(cause: unknown): Promise<{ status: number; body: Record<string, unknown> } | null> {
  const context = (cause as HttpFailure)?.context;
  if (!context || typeof context.json !== "function") return null;
  try {
    return { status: context.status ?? 0, body: ((await context.json()) ?? {}) as Record<string, unknown> };
  } catch (unreadable: unknown) {
    console.warn("[funções] resposta sem detalhe", unreadable);
    return null;
  }
}

/** The reason written by the server ("Estoque insuficiente…"), or the given text when there is none. */
export async function serverReason(cause: unknown, fallback: string): Promise<string> {
  const reason = (await errorBody(cause))?.body.error;
  return typeof reason === "string" ? reason : fallback;
}
