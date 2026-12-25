import { describe, expect, inject, it } from "vitest";

describe("Páginas da aplicação", () => {
  const baseUrl = inject("baseUrl");

  it('deve retornar status 200 e exibir "Em construção" na home', async () => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();
    const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? "";
    const visibleBody = body
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "");

    expect(response.status).toBe(200);
    expect(visibleBody).toMatch(/em construção/i);
  });

  it("deve retornar status 404 para um endereço que não existe", async () => {
    const response = await fetch(`${baseUrl}/endereco-que-nao-existe`);

    expect(response.status).toBe(404);
  });
});
