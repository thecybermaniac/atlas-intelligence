import { describe, expect, it } from "vitest";

import { NIGERIA_MAP_BOUNDS, operationalIncidents } from "@/lib/mock-operations";

describe("Nigeria operational map data", () => {
  it("keeps all incident coordinates inside the Nigeria map bounds", () => {
    const [[west, south], [east, north]] = NIGERIA_MAP_BOUNDS;

    for (const { coordinates } of operationalIncidents) {
      const [longitude, latitude] = coordinates;
      expect(longitude).toBeGreaterThanOrEqual(west);
      expect(longitude).toBeLessThanOrEqual(east);
      expect(latitude).toBeGreaterThanOrEqual(south);
      expect(latitude).toBeLessThanOrEqual(north);
    }
  });

  it("includes mock activity in multiple regions beyond Lagos", () => {
    const districts = operationalIncidents.map((incident) => incident.district);

    expect(districts).toEqual(
      expect.arrayContaining(["Abuja — Wuse", "Kano — Fagge", "Enugu — Central", "Port Harcourt — GRA"]),
    );
  });
});