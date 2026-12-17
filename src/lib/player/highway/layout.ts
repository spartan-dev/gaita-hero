export type HighwayLayout = {
  lanes: number;
  laneTop: (lane: number) => number;
  laneHeight: number;
  hitX: number;
  pxPerWhole: number;
  labelWidth: number;
  top: number;
  bottom: number;
};

const LABEL_WIDTH = 34;
const TOP = 24;
const BOTTOM_MARGIN = 30;
const GROUP_GAP = 8;
const NARROW_WIDTH = 500;

/** Computes the lane geometry of the tablature canvas. One lane per hole, with a gap between hole groups. */
export const computeLayout = (p: {
  width: number;
  height: number;
  zoom: number;
  beatLen: number;
  holeGroups: readonly number[];
}): HighwayLayout => {
  const lanes = p.holeGroups.reduce((a, b) => a + b, 0);
  const laneHeight = (p.height - TOP - BOTTOM_MARGIN) / lanes;
  const groupOf: number[] = p.holeGroups.flatMap((size, g) => Array<number>(size).fill(g));
  const laneTop = (lane: number): number => TOP + 4 + lane * laneHeight + (groupOf[lane] ?? 0) * GROUP_GAP;
  return {
    lanes,
    laneTop,
    laneHeight,
    hitX: LABEL_WIDTH + Math.min(80, p.width * 0.16),
    pxPerWhole: (70 / p.beatLen) * p.zoom * (p.width < NARROW_WIDTH ? 0.8 : 1),
    labelWidth: LABEL_WIDTH,
    top: TOP,
    bottom: laneTop(lanes - 1) + laneHeight,
  };
};
