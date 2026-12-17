import { describe, expect, it } from "vitest";
import { readTextFile } from "./read-text-file";

describe("readTextFile", () => {
  it("returns the text of a readable file", async () => {
    expect(await readTextFile({ name: "a.abc", text: () => Promise.resolve("X:1") })).toEqual({ ok: true, text: "X:1" });
  });

  it("returns a readable error when the file cannot be read", async () => {
    const result = await readTextFile({ name: "gone.abc", text: () => Promise.reject(new Error("NotFoundError")) });
    expect(result).toEqual({
      ok: false,
      error: "No pude leer el archivo gone.abc. Comprueba que sigue en su carpeta y vuelve a abrirlo.",
    });
  });
});
