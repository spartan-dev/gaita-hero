export type ObjectUrlApi = { create: (blob: Blob) => string; revoke: (url: string) => void };

export type ObjectUrlSlot = { set: (blob: Blob) => string; clear: () => void };

const browserApi: ObjectUrlApi = {
  create: (blob) => URL.createObjectURL(blob),
  revoke: (url) => URL.revokeObjectURL(url),
};

/** Holds one object URL at a time and releases the old one, so large files do not stay in memory. */
export const createObjectUrlSlot = (api: ObjectUrlApi = browserApi): ObjectUrlSlot => {
  let current: string | null = null;
  const clear = (): void => {
    if (current) api.revoke(current);
    current = null;
  };
  return {
    set: (blob) => {
      clear();
      current = api.create(blob);
      return current;
    },
    clear,
  };
};
