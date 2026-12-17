import { describe, expect, it } from "vitest";
import { parseAbc } from "./abc";
import { expandRepeats } from "./timeline";

const expand = (abc: string) => expandRepeats(parseAbc(abc).items);

describe("expandRepeats", () => {
  it("plays a repeated section twice", () => {
    const t = expand("L:1/4\nK:C\n|: A B :|");
    expect(t.notes).toHaveLength(4);
    expect(t.total).toBe(1);
  });

  it("takes the first ending then the second", () => {
    const t = expand("L:1/4\nK:C\n|: A |1 B :|2 c |]");
    expect(t.notes.map((n) => n.midi)).toEqual([69, 71, 69, 72]);
  });

  it("plays on after the repeat when there is no second ending", () => {
    const t = expand("L:1/4\nK:C\n|: A |1 B :| c d |]");
    expect(t.notes.map((n) => n.midi)).toEqual([69, 71, 69, 72, 74]);
  });

  it("plays an ending shared by both passes twice", () => {
    const t = expand("L:1/4\nK:C\n|: A |1,2 B :|3 c |]");
    expect(t.notes.map((n) => n.midi)).toEqual([69, 71, 69, 71, 72]);
  });

  it("gives each note its start time", () => {
    const t = expand("L:1/4\nK:C\nA B");
    expect(t.notes.map((n) => n.start)).toEqual([0, 0.25]);
  });
});
