import { act, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminLayout from "./AdminLayout";

const auth = vi.hoisted(() => ({ value: { user: null as { id: string } | null, loading: true, signOut: vi.fn() } }));
const db = vi.hoisted(() => ({ isAdmin: true }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth.value }));
vi.mock("@/integrations/supabase/client", () => {
  const channel = { on: () => channel, subscribe: () => channel };
  return {
    supabase: {
      rpc: async () => ({ data: db.isAdmin, error: null }),
      from: () => ({ select: () => ({ eq: async () => ({ count: 0 }) }) }),
      channel: () => channel,
      removeChannel: vi.fn(),
    },
  };
});

function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tree = () => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/admin/pedidos"]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}><Route path="pedidos" element={<h1>Pedidos do admin</h1>} /></Route>
          <Route path="/auth" element={<h1>Login</h1>} />
          <Route path="/" element={<h1>Loja</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  const view = render(tree());
  return { refresh: () => act(async () => view.rerender(tree())) };
}

describe("AdminLayout", () => {
  beforeEach(() => { auth.value = { user: null, loading: true, signOut: vi.fn() }; db.isAdmin = true; });

  it("should keep the team on the page while the session comes back after a reload", async () => {
    const page = open();
    expect(screen.queryByRole("heading", { name: "Login" })).not.toBeInTheDocument();
    auth.value = { ...auth.value, user: { id: "u1" }, loading: false };
    await page.refresh();
    expect(await screen.findByRole("heading", { name: "Pedidos do admin" })).toBeInTheDocument();
  });

  it("should send a visitor to the sign-in page", async () => {
    auth.value = { ...auth.value, loading: false };
    open();
    expect(await screen.findByRole("heading", { name: "Login" })).toBeInTheDocument();
  });

  it("should send a customer back to the store", async () => {
    auth.value = { ...auth.value, user: { id: "u2" }, loading: false };
    db.isAdmin = false;
    open();
    expect(await screen.findByRole("heading", { name: "Loja" })).toBeInTheDocument();
  });
});
