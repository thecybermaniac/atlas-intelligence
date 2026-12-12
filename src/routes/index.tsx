import { createFileRoute } from "@tanstack/react-router";
import {
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Compass,
  Crosshair,
  Funnel,
  Gift,
  Layers3,
  Minus,
  Plus,
  Ruler,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { OperationalMap, type OperationalMapActions } from "@/components/operations/OperationalMap";
import { Button } from "@/components/ui/button";
import {
  operationalIncidents,
  type IncidentCategory,
  type OperationalIncident,
} from "@/lib/mock-operations";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nigeria Operations | Map Intelligence" },
      {
        name: "description",
        content: "Map-first operational intelligence and mock field activity across Nigeria.",
      },
      { property: "og:title", content: "Nigeria Operations | Map Intelligence" },
      {
        property: "og:description",
        content: "A nationwide operational map of incidents, patrols, and field teams across Nigeria.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const categoryDetails: Array<{
  id: IncidentCategory;
  label: string;
  icon: LucideIcon;
}> = [
  { id: "hazard", label: "Incidents", icon: TriangleAlert },
  { id: "medical", label: "Medical", icon: Plus },
  { id: "security", label: "Patrols", icon: ShieldCheck },
  { id: "team", label: "Field teams", icon: ShieldCheck },
];

const allCategories = new Set<IncidentCategory>(["hazard", "medical", "security", "team"]);

function formatMapDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
    .format(date)
    .replaceAll("/", ".");
}

function formatDateInput(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function Index() {
  const [visibleCategories, setVisibleCategories] = useState<ReadonlySet<IncidentCategory>>(
    allCategories,
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [displayDate, setDisplayDate] = useState(() => new Date(2026, 10, 29));
  const [selectedIncident, setSelectedIncident] = useState<OperationalIncident | null>(null);
  const [mapActions, setMapActions] = useState<OperationalMapActions | null>(null);
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "error">("loading");

  const searchResults = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return [];
    return operationalIncidents
      .filter((incident) => `${incident.label} ${incident.district}`.toLowerCase().includes(query))
      .slice(0, 4);
  }, [searchTerm]);

  const changeDate = (offset: number) => {
    setDisplayDate((current) => new Date(current.getFullYear(), current.getMonth(), current.getDate() + offset));
  };

  const toggleCategory = (category: IncidentCategory) => {
    setVisibleCategories((current) => {
      const next = new Set(current);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  const openSearch = () => {
    if (searchOpen) {
      setSearchTerm("");
      setSearchOpen(false);
      return;
    }
    setSearchOpen(true);
    setFilterOpen(false);
  };

  const openFilters = () => {
    setFilterOpen((open) => !open);
    setSearchOpen(false);
    setSearchTerm("");
  };

  const selectIncident = (incident: OperationalIncident) => {
    setSelectedIncident(incident);
    mapActions?.focusIncident(incident);
  };

  return (
    <main className="workspace-page">
      <OperationalMap
        visibleCategories={visibleCategories}
        searchTerm={searchTerm}
        onSelectIncident={setSelectedIncident}
        onActionsReady={setMapActions}
        onStatusChange={setMapStatus}
      />

      <aside className="side-rail" aria-label="Workspace navigation">
        <Button className="rail-brand" variant="ghost" size="icon" aria-label="Geo Intelligence home">
          <span>GI</span>
        </Button>
        <div className="rail-divider" />
        <Button
          className={`rail-button${alertsOpen ? " is-active" : ""}`}
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          aria-pressed={alertsOpen}
          onClick={() => {
            setAlertsOpen((open) => !open);
            setBriefingOpen(false);
          }}
          title="Notifications"
        >
          <Bell />
          <span className="rail-notification-dot" />
        </Button>
        <Button
          className={`rail-button${filterOpen ? " is-active" : ""}`}
          variant="ghost"
          size="icon"
          aria-label="Incident filters"
          aria-pressed={filterOpen}
          onClick={openFilters}
          title="Incident filters"
        >
          <SlidersHorizontal />
        </Button>
        <Button
          className={`rail-button${briefingOpen ? " is-active" : ""}`}
          variant="ghost"
          size="icon"
          aria-label="Regional briefing"
          aria-pressed={briefingOpen}
          onClick={() => {
            setBriefingOpen((open) => !open);
            setAlertsOpen(false);
          }}
          title="Regional briefing"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
            <path d="M12 11v5" stroke="var(--ops-panel)" strokeLinecap="round" />
            <circle cx="12" cy="8" r="1" fill="var(--ops-panel)" stroke="none" />
          </svg>
        </Button>
        <Button className="rail-button" variant="ghost" size="icon" aria-label="Measure distance" title="Measure distance">
          <Ruler />
        </Button>
        <Button className="rail-button" variant="ghost" size="icon" aria-label="Draw on map" title="Draw on map">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 4.25c2.1.16 4.3 1.12 4.7 3.1.54 2.56-2.4 4.14-4 5.82-1.42 1.58-1.18 3.55.73 4.75l2.26 1.43" />
            <path d="m13.03 15.58 5.77-5.77a1 1 0 0 1 1.41 0l1 1a1 1 0 0 1 0 1.41l-5.77 5.77-3.39 1.04 1.01-3.45Z" />
            <path d="m17.96 10.65 2.41 2.41" />
          </svg>
        </Button>
        <Button className="rail-button" variant="ghost" size="icon" aria-label="Operational reports" title="Operational reports">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3.5" y="3.5" width="17" height="17" rx="1.5" />
            <path d="M8 16v-3m4 3V8m4 8v-5" />
          </svg>
        </Button>
        <div className="rail-spacer" />
        <div className="rail-divider" />
        <Button className="rail-button" variant="ghost" size="icon" aria-label="Help" title="Help">
          <CircleHelp />
        </Button>
        <Button className="rail-button" variant="ghost" size="icon" aria-label="Workspace tools" title="Workspace tools">
          <Gift />
        </Button>
      </aside>

      <section className="location-panel" aria-label="Map location and date">
        <div className="location-panel__heading">
          <div>
            <p className="eyebrow">Regional location</p>
            <h1>Nigeria</h1>
          </div>
          <div className="location-panel__coordinates">
            <span className="live-indicator"><span /> Live</span>
            <span>9.0820° N, 8.6753° E</span>
          </div>
        </div>
        <div className="location-panel__toolbar">
          <Button
            className={`toolbar-icon${filterOpen ? " is-active" : ""}`}
            variant="ghost"
            size="icon"
            aria-label="Filter map markers"
            aria-pressed={filterOpen}
            onClick={openFilters}
            title="Filter map markers"
          >
            <Funnel />
          </Button>
          <Button
            className={`toolbar-icon${searchOpen ? " is-active" : ""}`}
            variant="ghost"
            size="icon"
            aria-label={searchOpen ? "Close search" : "Search map"}
            aria-pressed={searchOpen}
            onClick={openSearch}
            title="Search locations"
          >
            {searchOpen ? <X /> : <Search />}
          </Button>
          <span className="toolbar-divider" />
          <Button className="toolbar-icon" variant="ghost" size="icon" aria-label="Previous day" onClick={() => changeDate(-1)} title="Previous day">
            <ChevronLeft />
          </Button>
          <span className="location-panel__date" aria-live="polite">{formatMapDate(displayDate)}</span>
          <Button className="toolbar-icon" variant="ghost" size="icon" aria-label="Next day" onClick={() => changeDate(1)} title="Next day">
            <ChevronRight />
          </Button>
          <Button
            className={`toolbar-icon${calendarOpen ? " is-active" : ""}`}
            variant="ghost"
            size="icon"
            aria-label="Choose date"
            aria-expanded={calendarOpen}
            onClick={() => setCalendarOpen((open) => !open)}
            title="Choose date"
          >
            <CalendarDays />
          </Button>
        </div>

        {filterOpen && (
          <div className="filter-popover" role="group" aria-label="Visible map layers">
            <div className="popover-heading">
              <span>Map layers</span>
              <Button className="popover-close" variant="ghost" size="icon" aria-label="Close map layers" onClick={() => setFilterOpen(false)}>
                <X />
              </Button>
            </div>
            {categoryDetails.map(({ id, label, icon: Icon }) => {
              const isVisible = visibleCategories.has(id);
              const count = operationalIncidents.filter((incident) => incident.category === id).length;
              return (
                <Button
                  key={id}
                  className={`layer-row layer-row--${id}${isVisible ? " is-visible" : ""}`}
                  variant="ghost"
                  aria-pressed={isVisible}
                  onClick={() => toggleCategory(id)}
                >
                  <Icon />
                  <span>{label}</span>
                  <span className="layer-row__count">{count}</span>
                  <span className="layer-row__check">{isVisible && <Check />}</span>
                </Button>
              );
            })}
            <Button className="show-all-button" variant="ghost" onClick={() => setVisibleCategories(allCategories)}>
              Show all layers
            </Button>
          </div>
        )}

        {searchOpen && (
          <div className="search-popover">
            <label className="search-field">
              <Search aria-hidden="true" />
              <input
                autoFocus
                aria-label="Search districts and incidents"
                placeholder="Search districts or incidents"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") openSearch();
                }}
              />
            </label>
            {searchTerm.trim() && (
              <div className="search-results" aria-live="polite">
                {searchResults.length ? searchResults.map((incident) => (
                  <Button key={incident.id} className="search-result" variant="ghost" onClick={() => selectIncident(incident)}>
                    <span className={`result-dot result-dot--${incident.category}`} />
                    <span><strong>{incident.district}</strong><small>{incident.label}</small></span>
                    <ChevronRight />
                  </Button>
                )) : <p className="empty-search">No matching reports in this view.</p>}
              </div>
            )}
          </div>
        )}

        {calendarOpen && (
          <div className="calendar-popover">
            <label htmlFor="map-date">Review date</label>
            <input
              id="map-date"
              type="date"
              value={formatDateInput(displayDate)}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (value) setDisplayDate(new Date(`${value}T12:00:00`));
              }}
            />
          </div>
        )}
      </section>

      {alertsOpen && (
        <section className="floating-panel alert-panel" aria-label="Recent notifications">
          <div className="popover-heading">
            <span>Recent activity</span>
            <Button className="popover-close" variant="ghost" size="icon" aria-label="Close notifications" onClick={() => setAlertsOpen(false)}><X /></Button>
          </div>
          {operationalIncidents.slice(0, 3).map((incident) => (
            <button key={incident.id} className="activity-row" onClick={() => selectIncident(incident)}>
              <span className={`result-dot result-dot--${incident.category}`} />
              <span><strong>{incident.label}</strong><small>{incident.district} · {incident.time}</small></span>
            </button>
          ))}
        </section>
      )}

      {briefingOpen && (
        <section className="floating-panel briefing-panel" aria-label="Regional briefing">
          <div className="popover-heading">
            <span>Regional briefing</span>
            <Button className="popover-close" variant="ghost" size="icon" aria-label="Close briefing" onClick={() => setBriefingOpen(false)}><X /></Button>
          </div>
          <div className="briefing-stat"><span>Active reports</span><strong>{operationalIncidents.length}</strong></div>
          <div className="briefing-stat"><span>Teams in field</span><strong>{operationalIncidents.filter((incident) => incident.category === "team").length}</strong></div>
          <div className="briefing-stat"><span>Coverage area</span><strong>Nigeria</strong></div>
        </section>
      )}

      <div className="map-controls" aria-label="Map controls">
        <div className="map-controls__group">
          <Button className="map-control" variant="ghost" size="icon" aria-label="Zoom in" onClick={() => mapActions?.zoomIn()} title="Zoom in"><Plus /></Button>
          <Button className="map-control" variant="ghost" size="icon" aria-label="Zoom out" onClick={() => mapActions?.zoomOut()} title="Zoom out"><Minus /></Button>
        </div>
        <div className="map-controls__group">
          <Button className="map-control" variant="ghost" size="icon" aria-label="Recenter on Nigeria" onClick={() => mapActions?.recenter()} title="Recenter map"><Crosshair /></Button>
          <Button className="map-control" variant="ghost" size="icon" aria-label="Reset map rotation" onClick={() => mapActions?.northUp()} title="Reset rotation"><Compass /></Button>
          <Button
            className={`map-control${layersOpen ? " is-active" : ""}`}
            variant="ghost"
            size="icon"
            aria-label="Map layer settings"
            aria-pressed={layersOpen}
            onClick={() => setLayersOpen((open) => !open)}
            title="Map layer settings"
          >
            <Layers3 />
          </Button>
        </div>
        {layersOpen && (
          <div className="map-style-popover">
            <span className="popover-heading__text">Base map</span>
            <Button className="map-style-choice is-selected" variant="ghost" aria-pressed="true">
              <span className="style-swatch style-swatch--streets" />
              <span>Streets</span>
              <Check />
            </Button>
            <Button className="map-style-choice" variant="ghost" aria-pressed="false" disabled>
              <span className="style-swatch style-swatch--satellite" />
              <span>Satellite</span>
              <span className="coming-soon">Soon</span>
            </Button>
          </div>
        )}
      </div>

      {selectedIncident && (
        <section className="incident-detail" aria-label="Selected incident">
          <div className={`incident-detail__icon incident-detail__icon--${selectedIncident.category}`}>
            {selectedIncident.category === "hazard" ? <TriangleAlert /> : selectedIncident.category === "medical" ? <Plus /> : <ShieldCheck />}
          </div>
          <div className="incident-detail__content">
            <span className="eyebrow">{selectedIncident.time} · {selectedIncident.district}</span>
            <strong>{selectedIncident.label}</strong>
            <p>{selectedIncident.detail}</p>
          </div>
          <Button className="popover-close" variant="ghost" size="icon" aria-label="Close incident details" onClick={() => setSelectedIncident(null)}><X /></Button>
        </section>
      )}

      <div className="map-status" aria-live="polite">
        <span className={`map-status__signal map-status__signal--${mapStatus}`} />
        <span>{mapStatus === "ready" ? "Map data current" : mapStatus === "error" ? "Map connection interrupted" : "Connecting to map"}</span>
      </div>
    </main>
  );
}
