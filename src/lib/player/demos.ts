export type Demo = { title: string; abc: string };

export const DEMOS: readonly Demo[] = [
  {
    title: "Skudrinka 2 (trad.)",
    abc: `X:4
T:Skudrinka 2
C:Trad.
M:C
L:1/8
Q:1/4=100
K:Amin
|: BA Ae/d/ c/B/c dG | BA Ae/d/ c/B/c dB | GA Ae/d/ c/B/c dG | B A/G/ Ae A2 A2 :|
|: e/^f/g/a/ g/^f/e/d/ c3/2G/ c/d/B/G/ | BA A/G/e/d/ c3/2G/ c/d/B/G/ | e/^f/g/a/ g/^f/e/d/ c3/2G/ c/d/B/G/ | c/B/A/G/ dG A2 A2 :|`,
  },
  {
    title: "Danza de prueba (original, 6/8)",
    abc: `X:1
T:Danza de prueba
M:6/8
L:1/8
Q:3/8=80
K:Gmix
|: G2A B2c | d2e d2B | c2B A2G | A3 A2B |
G2A B2c | d2e f2e | d2B A2B | G3 G3 :|
|: g2f e2d | e2f g3 | a2g f2e | d3 d2B |
c2B A2G | A2B c2d | B2A G2A | G3 G3 :|`,
  },
  {
    title: "Escala completa de la gaita",
    abc: `X:2
T:Escala de la gaita
M:4/4
L:1/4
Q:1/4=80
K:Gmix
G A B c | d e f g | a4 | a g ^f e | d c B A | G4 |]`,
  },
  {
    title: "Himno a la alegría (Beethoven)",
    abc: `X:3
T:Himno a la alegría
M:4/4
L:1/4
Q:1/4=100
K:G
|: B B c d | d c B A | G G A B |1 B3/2 A/ A2 :|2 A3/2 G/ G2 |]`,
  },
];
