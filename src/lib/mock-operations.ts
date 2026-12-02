export type IncidentCategory = "hazard" | "medical" | "security" | "team";

export type OperationalIncident = {
  id: string;
  category: IncidentCategory;
  label: string;
  district: string;
  time: string;
  detail: string;
  coordinates: [number, number];
};

export const operationalIncidents: OperationalIncident[] = [
  {
    id: "hazard-surulere",
    category: "hazard",
    label: "Road obstruction",
    district: "Surulere",
    time: "14:22",
    detail: "Traffic is slowing near Western Avenue. Field team notified.",
    coordinates: [3.355, 6.500],
  },
  {
    id: "medical-ebute-metta",
    category: "medical",
    label: "Medical response",
    district: "Ebute Metta",
    time: "14:18",
    detail: "Response unit dispatched to the mainland corridor.",
    coordinates: [3.391, 6.502],
  },
  {
    id: "hazard-eko-bridge",
    category: "hazard",
    label: "Traffic incident",
    district: "Eko Bridge",
    time: "14:11",
    detail: "A vehicle breakdown is affecting the inbound lane.",
    coordinates: [3.387, 6.455],
  },
  {
    id: "security-apapa",
    category: "security",
    label: "Patrol check-in",
    district: "Apapa",
    time: "14:07",
    detail: "West sector patrol reported clear conditions.",
    coordinates: [3.354, 6.443],
  },
  {
    id: "hazard-lagos-island",
    category: "hazard",
    label: "Road disruption",
    district: "Lagos Island",
    time: "13:56",
    detail: "Temporary closure reported near the island approach.",
    coordinates: [3.397, 6.438],
  },
  {
    id: "security-ikoyi",
    category: "security",
    label: "Patrol check-in",
    district: "Ikoyi",
    time: "13:48",
    detail: "Central sector patrol is on schedule.",
    coordinates: [3.442, 6.451],
  },
  {
    id: "medical-victoria-island",
    category: "medical",
    label: "Medical response",
    district: "Victoria Island",
    time: "13:39",
    detail: "A mobile response unit is en route.",
    coordinates: [3.427, 6.425],
  },
  {
    id: "security-lekki",
    category: "security",
    label: "Patrol check-in",
    district: "Lekki–Epe Expressway",
    time: "13:28",
    detail: "East sector patrol is monitoring the expressway.",
    coordinates: [3.505, 6.430],
  },
  {
    id: "team-lekki-phase-one",
    category: "team",
    label: "Field team",
    district: "Lekki Phase 1",
    time: "13:17",
    detail: "Team Bravo checked in at the eastern perimeter.",
    coordinates: [3.535, 6.448],
  },
  {
    id: "team-victoria-island",
    category: "team",
    label: "Field team",
    district: "Victoria Island",
    time: "13:05",
    detail: "Team Alpha is stationed south of the lagoon.",
    coordinates: [3.434, 6.405],
  },
];