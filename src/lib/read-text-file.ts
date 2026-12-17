export type TextSource = { name: string; text: () => Promise<string> };

export type ReadResult = { ok: true; text: string } | { ok: false; error: string };

/** Reads a picked file as text. A read failure gives a Spanish message for the UI. */
export const readTextFile = async (file: TextSource): Promise<ReadResult> => {
  try {
    return { ok: true, text: await file.text() };
  } catch {
    return {
      ok: false,
      error: `No pude leer el archivo ${file.name}. Comprueba que sigue en su carpeta y vuelve a abrirlo.`,
    };
  }
};
