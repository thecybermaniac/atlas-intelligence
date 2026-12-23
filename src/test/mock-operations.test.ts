import { describe, expect, it } from "vitest";

import {
  areas,
  buildRouteOptions,
  distanceKm,
  getRegion,
  layerOfKind,
  markersInRegion,
  NIGERIA_MAP_BOUNDS,
  operationalMarkers,
  regions,
} from "@/lib/mock-operations";

describe("Operational map data", () => {
  it("keeps every marker, area and region inside the Nigeria map bounds", () => {
    const [[west, south], [east, north]] = NIGERIA_MAP_BOUNDS;
    const points = [
      ...operationalMarkers.map((marker) => marker.coordinates),
      ...areas.flatMap((area) => area.polygon),
      ...regions.map((region) => region.center),
    ];

    for (const [longitude, latitude] of points) {
      expect(longitude).toBeGreaterThanOrEqual(west);
      expect(longitude).toBeLessThanOrEqual(east);
      expect(latitude).toBeGreaterThanOrEqual(south);
      expect(latitude).toBeLessThanOrEqual(north);
    }
  });

  it("includes mock activity in cities beyond Lagos", () => {
    const districts = operationalMarkers.map((marker) => marker.district);

    expect(districts).toEqual(
      expect.arrayContaining([
        "Abuja — Wuse",
        "Kano — Fagge",
        "Enugu — Central",
        "Port Harcourt — GRA",
      ]),
    );
  });

  it("covers every layer in the default Lagos view", () => {
    const layers = new Set(markersInRegion("lagos").map((marker) => layerOfKind[marker.kind]));

    expect([...layers].sort()).toEqual(["hospitals", "incidents", "police", "safe"]);
  });

  it("gives every marker a unique id", () => {
    const ids = operationalMarkers.map((marker) => marker.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("closes each district outline", () => {
    for (const { polygon } of areas) {
      expect(polygon[0]).toEqual(polygon.at(-1));
    }
  });
});

describe("Safer-route options", () => {
  const origin = getRegion("lagos").origin.coordinates;
  const destination = getRegion("lagos").center;

  it("starts and ends at the chosen points", () => {
    for (const option of buildRouteOptions(origin, destination)) {
      expect(option.path[0]).toEqual(origin);
      const last = option.path.at(-1);
      expect(last?.[0]).toBeCloseTo(destination[0], 6);
      expect(last?.[1]).toBeCloseTo(destination[1], 6);
    }
  });

  it("makes the recommended route longer and the fastest route quicker", () => {
    const [recommended, fastest] = buildRouteOptions(origin, destination);

    expect(recommended?.id).toBe("recommended");
    expect(fastest?.id).toBe("fastest");
    expect(recommended?.km).toBeGreaterThan(distanceKm(origin, destination));
    expect(fastest?.minutes).toBeLessThan(recommended?.minutes ?? 0);
  });
});
