import { Car, Check, MapPinOff, Route, ShieldCheck, X } from "lucide-react";
import type { ReactNode } from "react";

import { kindLabels, MarkerBadge } from "@/components/operations/MarkerBadge";
import { Button } from "@/components/ui/button";
import {
  formatKm,
  isIncident,
  nearbyMarkers,
  type AreaIntel,
  type FacilityIntel,
  type IncidentIntel,
  type OperationalMarker,
  type RouteOption,
} from "@/lib/mock-operations";

type Tone = "good" | "warn" | "bad";

function PanelShell({
  label,
  title,
  subtitle,
  onClose,
  children,
  footer,
  className = "",
}: {
  label: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <aside className={`intel-panel ${className}`} aria-label={label}>
      <header className="intel-panel__header">
        <p className="eyebrow">{label}</p>
        <h2>{title}</h2>
        {subtitle && <p className="intel-panel__subtitle">{subtitle}</p>}
        <Button
          className="panel-close"
          variant="ghost"
          size="icon"
          aria-label={`Close ${label.toLowerCase()}`}
          onClick={onClose}
        >
          <X />
        </Button>
      </header>
      <div className="intel-panel__body">{children}</div>
      {footer && <footer className="intel-panel__footer">{footer}</footer>}
    </aside>
  );
}

function StatusChip({ tone, children }: { tone: Tone | "info"; children: ReactNode }) {
  return (
    <span className={`status-chip status-chip--${tone}`}>
      <span aria-hidden="true" />
      {children}
    </span>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="intel-section">
      <h3 className="eyebrow">{title}</h3>
      {children}
    </section>
  );
}

function ListRow({
  marker,
  meta,
  onSelect,
}: {
  marker: OperationalMarker;
  meta: string;
  onSelect: (marker: OperationalMarker) => void;
}) {
  return (
    <li>
      <button type="button" className="list-row" onClick={() => onSelect(marker)}>
        <MarkerBadge kind={marker.kind} />
        <span>
          <strong>{marker.label}</strong>
          <small>{meta}</small>
        </span>
      </button>
    </li>
  );
}

/* A tiny outline of the district, drawn from its own polygon, in place of a map screenshot. */
function AreaThumbnail({ area }: { area: AreaIntel }) {
  const xs = area.polygon.map(([lng]) => lng);
  const ys = area.polygon.map(([, lat]) => lat);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const width = 300;
  const height = 96;
  const scale = Math.min((width - 80) / (maxX - minX), (height - 30) / (maxY - minY));
  const offsetX = (width - (maxX - minX) * scale) / 2;
  const offsetY = (height - (maxY - minY) * scale) / 2;
  const points = area.polygon
    .map(
      ([lng, lat]) =>
        `${(offsetX + (lng - minX) * scale).toFixed(1)},${(offsetY + (maxY - lat) * scale).toFixed(1)}`,
    )
    .join(" ");
  return (
    <div className="area-thumbnail" role="img" aria-label={`Outline of ${area.name}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <polygon points={points} />
      </svg>
      <span>{area.name}</span>
    </div>
  );
}

export function AreaPanel({
  area,
  onClose,
  onPlanRoute,
  onSelectMarker,
}: {
  area: AreaIntel;
  onClose: () => void;
  onPlanRoute: () => void;
  onSelectMarker: (marker: OperationalMarker) => void;
}) {
  const incidents = nearbyMarkers(area.center, isIncident, 2, 3);
  const facilities = nearbyMarkers(area.center, (marker) => !isIncident(marker), 3, 4);

  return (
    <PanelShell
      label="Location intelligence"
      title={area.name}
      subtitle={`${area.state}  /  ${area.lga}`}
      onClose={onClose}
      footer={
        <Button className="panel-action panel-action--green" onClick={onPlanRoute}>
          <Route /> Plan Safer Route
        </Button>
      }
    >
      <AreaThumbnail area={area} />
      <Section title="Geographical overview">
        <p className="intel-copy intel-copy--muted">{area.summary}</p>
      </Section>
      <div className="intel-card">
        <strong>Security summary</strong>
        <div className="intel-card__row">
          <StatusChip tone={area.activity.tone}>{area.activity.label}</StatusChip>
          <span>{area.reports24h} reports / 24h</span>
        </div>
        <small>Scenario assessment · Not a safety guarantee</small>
      </div>
      <Section title="Recent incidents">
        {incidents.length ? (
          <ul className="list-rows">
            {incidents.map(({ marker }) => (
              <ListRow
                key={marker.id}
                marker={marker}
                meta={`${marker.district} · ${marker.ago}`}
                onSelect={onSelectMarker}
              />
            ))}
          </ul>
        ) : (
          <p className="intel-copy intel-copy--muted">
            No reports in this area in the last 24 hours.
          </p>
        )}
      </Section>
      <Section title="Nearby facilities">
        {facilities.length ? (
          <ul className="list-rows">
            {facilities.map(({ marker, km }) => (
              <ListRow
                key={marker.id}
                marker={marker}
                meta={`${marker.facility?.subtype ?? kindLabels[marker.kind]} · ${formatKm(km)}`}
                onSelect={onSelectMarker}
              />
            ))}
          </ul>
        ) : (
          <p className="intel-copy intel-copy--muted">No mapped facilities within 4 km.</p>
        )}
      </Section>
    </PanelShell>
  );
}

function incidentDefaults(marker: OperationalMarker): IncidentIntel {
  return {
    reportId: `GI–${2400 + ((marker.id.length * 37) % 500)}`,
    category: marker.kind === "traffic" ? "Traffic & roads" : "Crime & safety",
    priority: "Low",
    verified: false,
    reportedAt: `Today · ${marker.time} WAT`,
    locationLine: marker.district,
    accuracy: "Approximate location · Within 300 m",
    verification: {
      headline: "Awaiting corroboration",
      method: "Single community report",
      reviewedAt: "Not yet reviewed",
    },
  };
}

const priorityTone: Record<IncidentIntel["priority"], Tone> = {
  Low: "good",
  Medium: "warn",
  High: "bad",
};

export function IncidentPanel({
  marker,
  avoided,
  onToggleAvoid,
  onClose,
  onSelectMarker,
}: {
  marker: OperationalMarker;
  avoided: boolean;
  onToggleAvoid: () => void;
  onClose: () => void;
  onSelectMarker: (marker: OperationalMarker) => void;
}) {
  const intel = marker.incident ?? incidentDefaults(marker);
  const related = nearbyMarkers(marker.coordinates, isIncident, 2, 6, marker.id);

  return (
    <PanelShell
      label="Incident intelligence"
      title={marker.label}
      subtitle={`Report ${intel.reportId}  ·  ${intel.category}`}
      onClose={onClose}
      className="intel-panel--incident"
      footer={
        <Button
          className={`panel-action panel-action--red${avoided ? " is-active" : ""}`}
          aria-pressed={avoided}
          onClick={onToggleAvoid}
        >
          <MapPinOff /> {avoided ? "Avoiding this area" : "Avoid Area / Route"}
        </Button>
      }
    >
      <div className="chip-row">
        <StatusChip tone={intel.verified ? "good" : "info"}>
          {intel.verified ? "Verified" : "Unverified"}
        </StatusChip>
        <StatusChip tone={priorityTone[intel.priority]}>{intel.priority} Priority</StatusChip>
      </div>
      <Section title="Incident description">
        <p className="intel-copy">{marker.detail}</p>
      </Section>
      <dl className="intel-card intel-facts">
        <div>
          <dt className="eyebrow">Reported</dt>
          <dd>{intel.reportedAt}</dd>
        </div>
        <div>
          <dt className="eyebrow">Location</dt>
          <dd>{intel.locationLine}</dd>
          <small>{intel.accuracy}</small>
        </div>
      </dl>
      <Section title="Verification">
        <div className="intel-card intel-card--deep">
          <strong>{intel.verification.headline}</strong>
          <span>{intel.verification.method}</span>
          <small>{intel.verification.reviewedAt}</small>
        </div>
      </Section>
      <Section title="Related incidents">
        {related.length ? (
          <ul className="list-rows">
            {related.map(({ marker: item, km }) => (
              <ListRow
                key={item.id}
                marker={item}
                meta={`${formatKm(km)} away  ·  ${item.ago}`}
                onSelect={onSelectMarker}
              />
            ))}
          </ul>
        ) : (
          <p className="intel-copy intel-copy--muted">No related reports within 6 km.</p>
        )}
      </Section>
    </PanelShell>
  );
}

const facilityTagline: Record<OperationalMarker["kind"], string> = {
  hospital: "Emergency care",
  police: "Public safety",
  safe: "Assembly point",
  strategic: "Emergency coordination",
  crime: "Reported area",
  traffic: "Reported area",
};

const facilityServices: Record<OperationalMarker["kind"], string[]> = {
  hospital: ["Emergency & urgent care", "General medical services", "Ambulance access"],
  police: ["Incident reporting", "Patrol dispatch", "Community liaison"],
  safe: ["Staffed assembly point", "Basic first aid"],
  strategic: ["Emergency coordination", "First aid station"],
  crime: [],
  traffic: [],
};

function facilityDefaults(marker: OperationalMarker): FacilityIntel {
  return {
    name: marker.label,
    subtype: kindLabels[marker.kind],
    status: { label: "Hours not listed", tone: "warn" },
    address: marker.district,
    region: "Nigeria",
    services: facilityServices[marker.kind],
    notice:
      "Opening hours and service availability shown are example data. Contact the facility directly.",
  };
}

export function FacilityPanel({
  marker,
  onClose,
  onGetDirections,
  onSelectMarker,
}: {
  marker: OperationalMarker;
  onClose: () => void;
  onGetDirections: () => void;
  onSelectMarker: (marker: OperationalMarker) => void;
}) {
  const facility = marker.facility ?? facilityDefaults(marker);
  const security = nearbyMarkers(
    marker.coordinates,
    (item) => item.kind === "police",
    1,
    8,
    marker.id,
  )[0];

  return (
    <PanelShell
      label="Facility intelligence"
      title={facility.name}
      subtitle={`${facility.subtype}  /  ${facilityTagline[marker.kind]}`}
      onClose={onClose}
      className="intel-panel--facility"
      footer={
        <Button className="panel-action panel-action--blue" onClick={onGetDirections}>
          <Car /> Get Directions
        </Button>
      }
    >
      <div className="chip-row">
        <StatusChip tone={facility.status.tone}>{facility.status.label}</StatusChip>
        <span className={`status-chip status-chip--kind status-chip--${marker.kind}`}>
          <span aria-hidden="true" />
          {kindLabels[marker.kind]}
        </span>
      </div>
      <div className="facility-locator" role="img" aria-label={`${facility.name} on the map`}>
        <MarkerBadge kind={marker.kind} size="large" />
      </div>
      <div className="facility-address">
        <strong>{facility.address}</strong>
        <span>{facility.region}</span>
      </div>
      {facility.services.length > 0 && (
        <Section title="Services & capabilities">
          <ul className="service-list">
            {facility.services.map((service) => (
              <li key={service}>
                <span aria-hidden="true">
                  <ShieldCheck />
                </span>
                {service}
              </li>
            ))}
          </ul>
        </Section>
      )}
      <div className="intel-card">
        <strong>Confirm before travelling</strong>
        <span>{facility.notice}</span>
      </div>
      {security && (
        <Section title="Nearby security">
          <ul className="list-rows">
            <ListRow
              marker={security.marker}
              meta={`${security.marker.facility?.subtype ?? kindLabels.police}  ·  ${formatKm(security.km)}`}
              onSelect={onSelectMarker}
            />
          </ul>
        </Section>
      )}
    </PanelShell>
  );
}

export function RoutePlanner({
  originName,
  destinationName,
  options,
  activeId,
  started,
  onChoose,
  onStart,
  onClose,
}: {
  originName: string;
  destinationName: string;
  options: RouteOption[];
  activeId: RouteOption["id"];
  started: boolean;
  onChoose: (id: RouteOption["id"]) => void;
  onStart: () => void;
  onClose: () => void;
}) {
  return (
    <aside className="route-planner" aria-label="Safer-route planning">
      <header>
        <p className="eyebrow">Safer-route planning</p>
        <h2>Move with more context.</h2>
        <Button
          className="panel-close"
          variant="ghost"
          size="icon"
          aria-label="Close route planning"
          onClick={onClose}
        >
          <X />
        </Button>
      </header>
      <ol className="route-stops">
        <li>
          <span className="waypoint">A</span>
          {originName}
        </li>
        <li>
          <span className="waypoint">B</span>
          {destinationName}
        </li>
      </ol>
      <h3 className="eyebrow">Route options</h3>
      <div className="route-options" role="group" aria-label="Route options">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`route-option route-option--${option.id}${activeId === option.id ? " is-active" : ""}`}
            aria-pressed={activeId === option.id}
            onClick={() => onChoose(option.id)}
          >
            <span className="route-option__title">
              {option.title}
              {activeId === option.id && <Check aria-hidden="true" />}
            </span>
            <span className="route-option__figures">
              <strong>{option.minutes} min</strong>
              <span>{option.km.toFixed(1)} km</span>
            </span>
            <span className={`route-option__note route-option__note--${option.tone}`}>
              {option.note}
            </span>
          </button>
        ))}
      </div>
      <p className="intel-copy intel-copy--muted route-disclaimer">
        Relative to example reports, not a guarantee of safety. Conditions may change.
      </p>
      <Button className="panel-action panel-action--green" aria-pressed={started} onClick={onStart}>
        <Route /> {started ? "Stop Route" : "Start Route"}
      </Button>
    </aside>
  );
}
