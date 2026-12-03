import { IssueCategory } from "./types";

export const CATEGORY_META: Record<
  IssueCategory,
  {
    description: string;
    image: string;
  }
> = {
  "Road Damage": {
    description: "Potholes, cracked asphalt, sunken manholes, and damaged carriageways.",
    image: "/images/cat-road.svg",
  },
  "Garbage Accumulation": {
    description: "Overflowing community bins, illegal dumping, and uncollected street waste.",
    image: "/images/cat-garbage.svg",
  },
  Waterlogging: {
    description: "Flooded intersections, blocked storm drains, and stagnant rainwater pools.",
    image: "/images/cat-water.svg",
  },
  "Broken Streetlights": {
    description: "Non-functional street lamps, flickering poles, and dark pedestrian corridors.",
    image: "/images/cat-streetlight.svg",
  },
  "Open Drains": {
    description: "Uncovered stormwater channels, missing slabs, and hazardous roadside trenches.",
    image: "/images/cat-drain.svg",
  },
  "Public Infrastructure": {
    description: "Damaged bus shelters, broken benches, pedestrian railings, and civic signage.",
    image: "/images/cat-infra.svg",
  },
};
