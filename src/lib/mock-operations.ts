export type LngLat = [number, number];

export type MarkerKind = "crime" | "traffic" | "police" | "hospital" | "safe" | "strategic";
export type LayerId = "incidents" | "police" | "hospitals" | "safe";
export type RegionId = "lagos" | "abuja" | "port-harcourt";

export type IncidentIntel = {
  reportId: string;
  category: string;
  priority: "Low" | "Medium" | "High";
  verified: boolean;
  reportedAt: string;
  locationLine: string;
  accuracy: string;
  verification: { headline: string; method: string; reviewedAt: string };
};

export type FacilityIntel = {
  name: string;
  subtype: string;
  status: { label: string; tone: "good" | "warn" };
  address: string;
  region: string;
  services: string[];
  notice: string;
};

export type OperationalMarker = {
  id: string;
  kind: MarkerKind;
  regionId: RegionId | "national";
  label: string;
  district: string;
  time: string;
  ago: string;
  detail: string;
  coordinates: LngLat;
  incident?: IncidentIntel;
  facility?: FacilityIntel;
};

export type MarkerCluster = {
  id: string;
  regionId: RegionId;
  count: number;
  place: string;
  coordinates: LngLat;
};

export type AreaIntel = {
  id: string;
  regionId: RegionId;
  name: string;
  state: string;
  lga: string;
  summary: string;
  activity: { label: string; tone: "good" | "warn" | "bad" };
  reports24h: number;
  center: LngLat;
  polygon: LngLat[];
};

export type Region = {
  id: RegionId;
  name: string;
  coordinatesLabel: string;
  overviewLabel: string;
  center: LngLat;
  zoom: number;
  mobileZoom: number;
  origin: { name: string; coordinates: LngLat };
};

export type RouteOption = {
  id: "recommended" | "fastest";
  title: string;
  minutes: number;
  km: number;
  note: string;
  tone: "good" | "warn";
  path: LngLat[];
};

/* Navigation is limited to Nigeria. */
export const NIGERIA_MAP_CENTER: LngLat = [8.6753, 9.082];
export const NIGERIA_MAP_BOUNDS: [LngLat, LngLat] = [
  [2.6, 4.0],
  [15, 14.2],
];

export const regions: Region[] = [
  {
    id: "lagos",
    name: "Lagos, Nigeria",
    coordinatesLabel: "6.5244° N, 3.3792° E",
    overviewLabel: "Lagos metropolitan area",
    center: [3.43, 6.476],
    zoom: 12.2,
    mobileZoom: 11.2,
    origin: { name: "Surulere, Lagos", coordinates: [3.3555, 6.4985] },
  },
  {
    id: "abuja",
    name: "Abuja, Nigeria",
    coordinatesLabel: "9.0765° N, 7.3986° E",
    overviewLabel: "Federal Capital Territory",
    center: [7.4786, 9.0579],
    zoom: 12,
    mobileZoom: 11,
    origin: { name: "Garki, Abuja", coordinates: [7.4898, 9.0292] },
  },
  {
    id: "port-harcourt",
    name: "Port Harcourt, Nigeria",
    coordinatesLabel: "4.8156° N, 7.0498° E",
    overviewLabel: "Niger Delta region",
    center: [7.0134, 4.8156],
    zoom: 12,
    mobileZoom: 11,
    origin: { name: "Old GRA, Port Harcourt", coordinates: [7.0121, 4.7969] },
  },
];

export const layerOfKind: Record<MarkerKind, LayerId> = {
  crime: "incidents",
  traffic: "incidents",
  police: "police",
  hospital: "hospitals",
  safe: "safe",
  strategic: "safe",
};

export const layerDetails: Array<{ id: LayerId; label: string }> = [
  { id: "incidents", label: "Incidents" },
  { id: "police", label: "Police" },
  { id: "hospitals", label: "Hospitals" },
  { id: "safe", label: "Safe zones" },
];

export const isIncident = (marker: OperationalMarker) => layerOfKind[marker.kind] === "incidents";

export const operationalMarkers: OperationalMarker[] = [
  /* Lagos */
  {
    id: "crime-awolowo",
    kind: "crime",
    regionId: "lagos",
    label: "Suspicious activity",
    district: "Awolowo Road",
    time: "14:08",
    ago: "24 min ago",
    detail:
      "A suspicious vehicle was reported near the Awolowo Road junction. Local responders have been notified. Exercise awareness in the surrounding area.",
    coordinates: [3.4385, 6.4528],
    incident: {
      reportId: "GI–2481",
      category: "Crime & safety",
      priority: "Medium",
      verified: true,
      reportedAt: "13 Nov 2026 · 14:08 WAT",
      locationLine: "Awolowo Road, Ikoyi",
      accuracy: "Approximate location · Within 150 m",
      verification: {
        headline: "Corroborated by 2 example sources",
        method: "Community report + analyst review",
        reviewedAt: "Reviewed at 14:21 WAT",
      },
    },
  },
  {
    id: "traffic-falomo",
    kind: "traffic",
    regionId: "lagos",
    label: "Road obstruction",
    district: "Falomo junction",
    time: "13:26",
    ago: "1 hr ago",
    detail:
      "A stalled vehicle is slowing traffic at the Falomo junction. Expect delays towards Victoria Island.",
    coordinates: [3.4295, 6.4482],
  },
  {
    id: "crime-surulere",
    kind: "crime",
    regionId: "lagos",
    label: "Suspicious activity",
    district: "Surulere",
    time: "13:41",
    ago: "48 min ago",
    detail:
      "Residents reported an unattended vehicle near Western Avenue. Patrol has been informed.",
    coordinates: [3.3555, 6.4985],
  },
  {
    id: "crime-ebute-metta",
    kind: "crime",
    regionId: "lagos",
    label: "Reported disturbance",
    district: "Ebute Metta",
    time: "13:12",
    ago: "1 hr ago",
    detail:
      "A crowd disturbance was reported near the mainland rail corridor. Conditions are being monitored.",
    coordinates: [3.3872, 6.4685],
  },
  {
    id: "crime-lagos-island",
    kind: "crime",
    regionId: "lagos",
    label: "Road disruption",
    district: "Lagos Island",
    time: "12:58",
    ago: "2 hr ago",
    detail: "A temporary closure was reported near the island approach.",
    coordinates: [3.3985, 6.4488],
  },
  {
    id: "police-surulere",
    kind: "police",
    regionId: "lagos",
    label: "Surulere Police Division",
    district: "Surulere",
    time: "14:07",
    ago: "25 min ago",
    detail: "West sector patrol reported clear conditions.",
    coordinates: [3.3455, 6.4895],
    facility: {
      name: "Surulere Police Division",
      subtype: "Police station",
      status: { label: "Open 24 hours", tone: "good" },
      address: "Adeniran Ogunsanya Street, Surulere",
      region: "Surulere LGA, Lagos State, Nigeria",
      services: ["Incident reporting", "Patrol dispatch", "Community liaison"],
      notice:
        "Opening hours and service availability shown are example data. Contact the facility directly.",
    },
  },
  {
    id: "police-lagos-island",
    kind: "police",
    regionId: "lagos",
    label: "Lagos Island Police Division",
    district: "Lagos Island",
    time: "13:48",
    ago: "44 min ago",
    detail: "Central sector patrol is on schedule.",
    coordinates: [3.3855, 6.4435],
  },
  {
    id: "police-ikoyi",
    kind: "police",
    regionId: "lagos",
    label: "Ikoyi Police Division",
    district: "Ikoyi",
    time: "13:55",
    ago: "37 min ago",
    detail: "Central sector patrol is on schedule.",
    coordinates: [3.4455, 6.4568],
    facility: {
      name: "Ikoyi Police Division",
      subtype: "Police station",
      status: { label: "Open 24 hours", tone: "good" },
      address: "Bourdillon Road, Ikoyi",
      region: "Eti-Osa LGA, Lagos State, Nigeria",
      services: ["Incident reporting", "Patrol dispatch", "Community liaison"],
      notice:
        "Opening hours and service availability shown are example data. Contact the facility directly.",
    },
  },
  {
    id: "police-lekki",
    kind: "police",
    regionId: "lagos",
    label: "Lekki Police Post",
    district: "Lekki–Epe Expressway",
    time: "13:28",
    ago: "1 hr ago",
    detail: "East sector patrol is monitoring the expressway.",
    coordinates: [3.4905, 6.4335],
  },
  {
    id: "hospital-yaba",
    kind: "hospital",
    regionId: "lagos",
    label: "Yaba General Hospital",
    district: "Yaba",
    time: "13:52",
    ago: "40 min ago",
    detail: "Emergency unit is operating normally.",
    coordinates: [3.3745, 6.5175],
  },
  {
    id: "hospital-ikoyi",
    kind: "hospital",
    regionId: "lagos",
    label: "Ikoyi Medical Centre",
    district: "Ikoyi",
    time: "13:39",
    ago: "53 min ago",
    detail: "A mobile response unit is en route.",
    coordinates: [3.4345, 6.4458],
    facility: {
      name: "Ikoyi Medical Centre",
      subtype: "Hospital",
      status: { label: "Open 24 hours", tone: "good" },
      address: "Awolowo Road, Ikoyi",
      region: "Eti-Osa LGA, Lagos State, Nigeria",
      services: ["Emergency & urgent care", "General medical services", "Ambulance access"],
      notice:
        "Opening hours and service availability shown are example data. Contact the facility directly.",
    },
  },
  {
    id: "safe-victoria-island",
    kind: "safe",
    regionId: "lagos",
    label: "Victoria Island safe zone",
    district: "Victoria Island",
    time: "13:05",
    ago: "1 hr ago",
    detail: "A staffed assembly point is open to the public.",
    coordinates: [3.4065, 6.4212],
  },
  {
    id: "safe-lekki",
    kind: "safe",
    regionId: "lagos",
    label: "Lekki Phase 1 safe zone",
    district: "Lekki Phase 1",
    time: "13:17",
    ago: "1 hr ago",
    detail: "Team Bravo checked in at the eastern perimeter.",
    coordinates: [3.4725, 6.4392],
  },
  {
    id: "strategic-falomo",
    kind: "strategic",
    regionId: "lagos",
    label: "Falomo emergency point",
    district: "Falomo",
    time: "12:44",
    ago: "2 hr ago",
    detail: "Emergency coordination point for the Ikoyi corridor.",
    coordinates: [3.4285, 6.4395],
    facility: {
      name: "Falomo emergency point",
      subtype: "Other facility",
      status: { label: "Staffed", tone: "good" },
      address: "Falomo roundabout, Ikoyi",
      region: "Eti-Osa LGA, Lagos State, Nigeria",
      services: ["Emergency coordination", "First aid station"],
      notice: "Staffing shown is example data. Contact the facility directly.",
    },
  },

  /* Abuja */
  {
    id: "security-abuja-wuse",
    kind: "police",
    regionId: "abuja",
    label: "Federal patrol check-in",
    district: "Abuja — Wuse",
    time: "12:58",
    ago: "1 hr ago",
    detail: "Central district patrol confirmed clear conditions.",
    coordinates: [7.4951, 9.0579],
  },
  {
    id: "crime-abuja-garki",
    kind: "crime",
    regionId: "abuja",
    label: "Suspicious activity",
    district: "Abuja — Garki",
    time: "13:20",
    ago: "1 hr ago",
    detail: "An unattended bag was reported near the Garki market. Responders have been notified.",
    coordinates: [7.4898, 9.0292],
  },
  {
    id: "hospital-abuja-maitama",
    kind: "hospital",
    regionId: "abuja",
    label: "Maitama District Hospital",
    district: "Abuja — Maitama",
    time: "13:02",
    ago: "1 hr ago",
    detail: "Emergency unit is operating normally.",
    coordinates: [7.5008, 9.0851],
  },
  {
    id: "safe-abuja-central",
    kind: "safe",
    regionId: "abuja",
    label: "Central Area safe zone",
    district: "Abuja — Central Area",
    time: "12:30",
    ago: "2 hr ago",
    detail: "A staffed assembly point is open to the public.",
    coordinates: [7.4892, 9.0612],
  },

  /* Port Harcourt */
  {
    id: "team-port-harcourt",
    kind: "strategic",
    regionId: "port-harcourt",
    label: "Field team",
    district: "Port Harcourt — GRA",
    time: "12:24",
    ago: "2 hr ago",
    detail: "Team Charlie is monitoring the southern corridor.",
    coordinates: [7.0498, 4.8156],
  },
  {
    id: "traffic-port-harcourt",
    kind: "traffic",
    regionId: "port-harcourt",
    label: "Traffic incident",
    district: "Port Harcourt — Rumuola",
    time: "13:10",
    ago: "1 hr ago",
    detail: "A stalled vehicle is affecting the eastern approach.",
    coordinates: [7.0238, 4.8412],
  },
  {
    id: "police-port-harcourt",
    kind: "police",
    regionId: "port-harcourt",
    label: "Old GRA Police Station",
    district: "Port Harcourt — Old GRA",
    time: "13:33",
    ago: "59 min ago",
    detail: "Sector patrol reported normal traffic flow.",
    coordinates: [7.0121, 4.7969],
  },

  /* Other cities, shown on the national view */
  {
    id: "hazard-kano-fagge",
    kind: "traffic",
    regionId: "national",
    label: "Road disruption",
    district: "Kano — Fagge",
    time: "12:49",
    ago: "2 hr ago",
    detail: "Traffic is slowing near the northern market corridor.",
    coordinates: [8.5167, 12.0],
  },
  {
    id: "team-kaduna-central",
    kind: "strategic",
    regionId: "national",
    label: "Field team",
    district: "Kaduna — Central",
    time: "12:43",
    ago: "2 hr ago",
    detail: "Team Delta checked in along the city center route.",
    coordinates: [7.4383, 10.5105],
  },
  {
    id: "medical-jos-plateau",
    kind: "hospital",
    regionId: "national",
    label: "Plateau Specialist Hospital",
    district: "Jos — Plateau",
    time: "12:37",
    ago: "2 hr ago",
    detail: "A response unit is monitoring the central plateau corridor.",
    coordinates: [8.8921, 9.8965],
  },
  {
    id: "hazard-maiduguri",
    kind: "traffic",
    regionId: "national",
    label: "Road obstruction",
    district: "Maiduguri",
    time: "12:31",
    ago: "2 hr ago",
    detail: "A temporary obstruction was reported near the city approach.",
    coordinates: [13.15, 11.83],
  },
  {
    id: "security-benin-city",
    kind: "police",
    regionId: "national",
    label: "Edo sector patrol",
    district: "Benin City",
    time: "12:18",
    ago: "2 hr ago",
    detail: "Edo sector patrol reported normal traffic flow.",
    coordinates: [5.6256, 6.335],
  },
  {
    id: "hazard-enugu-central",
    kind: "traffic",
    regionId: "national",
    label: "Traffic incident",
    district: "Enugu — Central",
    time: "12:12",
    ago: "2 hr ago",
    detail: "A stalled vehicle is affecting the eastern approach.",
    coordinates: [7.4951, 6.4584],
  },
  {
    id: "medical-ibadan",
    kind: "hospital",
    regionId: "national",
    label: "Ibadan response unit",
    district: "Ibadan",
    time: "12:04",
    ago: "2 hr ago",
    detail: "A mobile response unit is en route to the city center.",
    coordinates: [3.947, 7.3775],
  },
  {
    id: "security-sokoto",
    kind: "police",
    regionId: "national",
    label: "Northwest sector patrol",
    district: "Sokoto",
    time: "11:57",
    ago: "3 hr ago",
    detail: "Northwest sector patrol confirmed its scheduled check-in.",
    coordinates: [5.234, 13.005],
  },
  {
    id: "hazard-calabar",
    kind: "traffic",
    regionId: "national",
    label: "Road disruption",
    district: "Calabar",
    time: "11:49",
    ago: "3 hr ago",
    detail: "A lane restriction is affecting the waterfront route.",
    coordinates: [8.3269, 4.9757],
  },
];

export const markerClusters: MarkerCluster[] = [
  { id: "cluster-yaba", regionId: "lagos", count: 8, place: "Yaba", coordinates: [3.3665, 6.5262] },
];

/* A loose ring around a centre, used for rough district outlines in the mock data. */
function outline(center: LngLat, radiusX: number, radiusY: number, wobble: number[]): LngLat[] {
  const ring = wobble.map((scale, index) => {
    const angle = (index / wobble.length) * Math.PI * 2;
    return [
      center[0] + Math.cos(angle) * radiusX * scale,
      center[1] + Math.sin(angle) * radiusY * scale,
    ] as LngLat;
  });
  return [...ring, ring[0] as LngLat];
}

export const areas: AreaIntel[] = [
  {
    id: "ikoyi",
    regionId: "lagos",
    name: "Ikoyi",
    state: "Lagos State",
    lga: "Eti-Osa LGA",
    summary: "An urban district on Lagos Island, connected to Victoria Island and the mainland.",
    activity: { label: "Moderate activity", tone: "warn" },
    reports24h: 3,
    center: [3.4385, 6.4525],
    polygon: [
      [3.4215, 6.456],
      [3.431, 6.461],
      [3.442, 6.4635],
      [3.4525, 6.4585],
      [3.454, 6.449],
      [3.445, 6.4425],
      [3.433, 6.4445],
      [3.4235, 6.448],
      [3.4215, 6.456],
    ],
  },
  {
    id: "victoria-island",
    regionId: "lagos",
    name: "Victoria Island",
    state: "Lagos State",
    lga: "Eti-Osa LGA",
    summary: "A commercial district on the Atlantic coast, linked to Ikoyi and Lekki.",
    activity: { label: "Low activity", tone: "good" },
    reports24h: 1,
    center: [3.4245, 6.4285],
    polygon: outline(
      [3.4245, 6.4285],
      0.026,
      0.0105,
      [1, 0.9, 1.05, 0.95, 1, 0.9, 1.05, 0.95, 1, 0.92],
    ),
  },
  {
    id: "surulere",
    regionId: "lagos",
    name: "Surulere",
    state: "Lagos State",
    lga: "Surulere LGA",
    summary:
      "A densely populated mainland district with a large stadium and several market corridors.",
    activity: { label: "Moderate activity", tone: "warn" },
    reports24h: 2,
    center: [3.3555, 6.4985],
    polygon: outline(
      [3.3555, 6.4985],
      0.0155,
      0.0135,
      [1, 0.92, 1.05, 0.95, 1, 0.9, 1.05, 0.95, 1, 0.92],
    ),
  },
];

/*
 * Mock route generator: two bent lines between the points. The recommended route detours around the
 * reported area, so it is longer; the fastest one runs close to a straight line.
 */
function bentPath(from: LngLat, to: LngLat, bend: number): LngLat[] {
  const steps = 8;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const lift = Math.sin(Math.PI * t) * bend;
    return [from[0] + dx * t - dy * lift, from[1] + dy * t + dx * lift] as LngLat;
  });
}

export function buildRouteOptions(origin: LngLat, destination: LngLat): RouteOption[] {
  const straightKm = distanceKm(origin, destination);
  const recommendedKm = straightKm * 1.18;
  const fastestKm = straightKm * 0.96;
  return [
    {
      id: "recommended",
      title: "Recommended",
      minutes: Math.max(1, Math.round(recommendedKm / 0.427)),
      km: recommendedKm,
      note: "Avoids 1 reported incident area",
      tone: "good",
      path: bentPath(origin, destination, 0.16),
    },
    {
      id: "fastest",
      title: "Fastest",
      minutes: Math.max(1, Math.round(fastestKm / 0.459)),
      km: fastestKm,
      note: "Passes 1 reported area",
      tone: "warn",
      path: bentPath(origin, destination, -0.05),
    },
  ];
}

export function getRegion(id: RegionId) {
  return regions.find((region) => region.id === id) ?? (regions[0] as Region);
}

export function distanceKm(from: LngLat, to: LngLat) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const deltaLat = toRadians(to[1] - from[1]);
  const deltaLng = toRadians(to[0] - from[0]);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(from[1])) * Math.cos(toRadians(to[1])) * Math.sin(deltaLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

export function formatKm(value: number) {
  return `${value.toFixed(1)} km`;
}

export function nearbyMarkers(
  center: LngLat,
  filter: (marker: OperationalMarker) => boolean,
  limit: number,
  maxKm: number,
  excludeId?: string,
) {
  return operationalMarkers
    .filter((marker) => marker.id !== excludeId && filter(marker))
    .map((marker) => ({ marker, km: distanceKm(center, marker.coordinates) }))
    .filter(({ km }) => km <= maxKm)
    .sort((a, b) => a.km - b.km)
    .slice(0, limit);
}

export function markersInRegion(regionId: RegionId) {
  return operationalMarkers.filter((marker) => marker.regionId === regionId);
}

export function matchesQuery(text: string, query: string) {
  return text.toLowerCase().includes(query.trim().toLowerCase());
}
