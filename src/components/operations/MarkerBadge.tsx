import {
  Crosshair,
  Plus,
  Shield,
  ShieldCheck,
  TrafficCone,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import type { MarkerKind } from "@/lib/mock-operations";

const icons: Record<MarkerKind, LucideIcon> = {
  crime: TriangleAlert,
  traffic: TrafficCone,
  police: Shield,
  hospital: Plus,
  safe: ShieldCheck,
  strategic: Crosshair,
};

export const kindLabels: Record<MarkerKind, string> = {
  crime: "Incident",
  traffic: "Road incident",
  police: "Police station",
  hospital: "Hospital",
  safe: "Safe zone",
  strategic: "Other facility",
};

/* The same round pin used on the map, drawn as a static badge for panels and lists. */
export function MarkerBadge({
  kind,
  size = "small",
}: {
  kind: MarkerKind;
  size?: "small" | "large";
}) {
  const Icon = icons[kind];
  return (
    <span
      className={`map-marker map-marker--${kind} map-marker--static map-marker--${size}`}
      aria-hidden="true"
    >
      <Icon />
    </span>
  );
}
