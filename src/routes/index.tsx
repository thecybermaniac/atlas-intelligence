import { createFileRoute } from "@tanstack/react-router";
import {
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ChartColumn,
  CircleHelp,
  Compass,
  Crosshair,
  Funnel,
  Gift,
  Info,
  Layers,
  Menu,
  Minus,
  PencilRuler,
  Plus,
  Ruler,
  Search,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  OperationalMap,
  type MapRoute,
  type OperationalMapActions,
} from "@/components/operations/OperationalMap";
import {
  AreaPanel,
  FacilityPanel,
  IncidentPanel,
  RoutePlanner,
} from "@/components/operations/panels";
import { Button } from "@/components/ui/button";
import {
  areas,
  buildRouteOptions,
  getRegion,
  isIncident,
  layerDetails,
  layerOfKind,
  markerClusters,
  markersInRegion,
  matchesQuery,
  operationalMarkers,
  regions,
  type AreaIntel,
  type LayerId,
  type LngLat,
  type OperationalMarker,
  type RegionId,
  type RouteOption,
} from "@/lib/mock-operations";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Atlas Intelligence | Operational map" },
      {
        name: "description",
        content:
          "Map-first location intelligence: incidents, police, hospitals and safe zones across Nigeria.",
      },
      { property: "og:title", content: "Atlas Intelligence | Operational map" },
      {
        property: "og:description",
        content:
          "See reported incidents, nearby facilities and safer routes on one live map of Nigeria.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const allLayers: ReadonlySet<LayerId> = new Set<LayerId>([
  "incidents",
  "police",
  "hospitals",
  "safe",
]);

type Selection = { type: "marker"; id: string } | { type: "area"; id: string } | null;
type Planner = {
  destination: { name: string; coordinates: LngLat };
  activeId: RouteOption["id"];
  started: boolean;
};
type SearchResult = { key: string; title: string; meta: string; pick: () => void };

function formatMapDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })
    .format(date)
    .replaceAll("/", ".");
}

function formatDateInput(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const pad = (value: number) => String(value).padStart(2, "0");

type RailItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
  alert?: boolean;
  soon?: boolean;
  onClick?: () => void;
};

function Index() {
  const [regionId, setRegionId] = useState<RegionId>("lagos");
  const [visibleLayers, setVisibleLayers] = useState<ReadonlySet<LayerId>>(allLayers);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [baseMapOpen, setBaseMapOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [displayDate, setDisplayDate] = useState(() => new Date(2026, 10, 29));
  const [selection, setSelection] = useState<Selection>(null);
  const [planner, setPlanner] = useState<Planner | null>(null);
  const [avoided, setAvoided] = useState<ReadonlySet<string>>(new Set());
  const [mapActions, setMapActions] = useState<OperationalMapActions | null>(null);

  const region = getRegion(regionId);
  const regionMarkers = useMemo(() => markersInRegion(regionId), [regionId]);

  const selectedMarker =
    selection?.type === "marker"
      ? (operationalMarkers.find((marker) => marker.id === selection.id) ?? null)
      : null;
  const selectedArea =
    selection?.type === "area" ? (areas.find((area) => area.id === selection.id) ?? null) : null;

  const routeOrigin = region.origin;
  const routeOptions = useMemo(
    () =>
      planner ? buildRouteOptions(routeOrigin.coordinates, planner.destination.coordinates) : [],
    [planner, routeOrigin],
  );
  const mapRoute: MapRoute | null = planner
    ? {
        options: routeOptions,
        activeId: planner.activeId,
        origin: routeOrigin.coordinates,
        destination: planner.destination.coordinates,
      }
    : null;

  const panelOpen = Boolean(selectedMarker || selectedArea);
  const plannerOpen = Boolean(planner);

  const closeFloating = useCallback(() => {
    setFilterOpen(false);
    setAlertsOpen(false);
    setCalendarOpen(false);
    setBaseMapOpen(false);
    setSearchOpen(false);
    setSearchTerm("");
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      closeFloating();
      setDrawerOpen(false);
      setSelection(null);
      setPlanner(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeFloating]);

  const changeDate = (offset: number) => {
    setDisplayDate(
      (current) => new Date(current.getFullYear(), current.getMonth(), current.getDate() + offset),
    );
  };

  const toggleLayer = (layer: LayerId) => {
    setVisibleLayers((current) => {
      const next = new Set(current);
      if (next.has(layer)) next.delete(layer);
      else next.add(layer);
      return next;
    });
  };

  const selectMarker = useCallback(
    (marker: OperationalMarker) => {
      if (marker.regionId !== "national") setRegionId(marker.regionId);
      setPlanner(null);
      setSelection({ type: "marker", id: marker.id });
      setSearchOpen(false);
      setSearchTerm("");
      setAlertsOpen(false);
      mapActions?.focusMarker(marker);
    },
    [mapActions],
  );

  const selectArea = useCallback(
    (area: AreaIntel) => {
      setRegionId(area.regionId);
      setPlanner(null);
      setSelection({ type: "area", id: area.id });
      setSearchOpen(false);
      setSearchTerm("");
      mapActions?.focusArea(area);
    },
    [mapActions],
  );

  const chooseRegion = useCallback(
    (id: RegionId) => {
      setRegionId(id);
      setSelection(null);
      setPlanner(null);
      setSearchOpen(false);
      setSearchTerm("");
      mapActions?.focusRegion(getRegion(id));
    },
    [mapActions],
  );

  const openPlanner = (destination: Planner["destination"]) => {
    setSelection(null);
    setPlanner({ destination, activeId: "recommended", started: false });
    const paths = buildRouteOptions(routeOrigin.coordinates, destination.coordinates).flatMap(
      (option) => option.path,
    );
    mapActions?.fitRoute(paths);
  };

  const closePlanner = () => setPlanner(null);

  const toggleFilter = () => {
    setFilterOpen((open) => !open);
    setAlertsOpen(false);
    setSearchOpen(false);
    setSearchTerm("");
    setCalendarOpen(false);
  };

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchTerm("");
      setSearchOpen(false);
      return;
    }
    setSearchOpen(true);
    setAlertsOpen(false);
    setFilterOpen(false);
    setCalendarOpen(false);
  };

  const searchResults = useMemo<SearchResult[]>(() => {
    const query = searchTerm.trim();
    if (!query) return [];
    const results: SearchResult[] = [
      ...regions
        .filter((candidate) => matchesQuery(candidate.name, query))
        .map((candidate) => ({
          key: `region-${candidate.id}`,
          title: candidate.name,
          meta: "Region",
          pick: () => chooseRegion(candidate.id),
        })),
      ...areas
        .filter((area) => matchesQuery(`${area.name} ${area.lga}`, query))
        .map((area) => ({
          key: `area-${area.id}`,
          title: area.name,
          meta: `${area.lga} · Area`,
          pick: () => selectArea(area),
        })),
      ...operationalMarkers
        .filter((marker) => matchesQuery(`${marker.label} ${marker.district}`, query))
        .map((marker) => ({
          key: marker.id,
          title: marker.label,
          meta: marker.district,
          pick: () => selectMarker(marker),
        })),
    ];
    return results.slice(0, 6);
  }, [searchTerm, chooseRegion, selectArea, selectMarker]);

  const incidentsInRegion = regionMarkers.filter(isIncident);
  const clusterTotal = markerClusters
    .filter((cluster) => cluster.regionId === regionId)
    .reduce((sum, cluster) => sum + cluster.count, 0);
  const layerCount = (layer: LayerId) =>
    regionMarkers.filter((marker) => layerOfKind[marker.kind] === layer).length;

  const toggleFromRail =
    (setter: (updater: (open: boolean) => boolean) => void, close?: () => void) => () => {
      setter((open) => !open);
      close?.();
      setDrawerOpen(false);
    };

  const railTop: RailItem[] = [
    {
      id: "alerts",
      label: "Notifications",
      icon: Bell,
      active: alertsOpen,
      alert: true,
      onClick: () => {
        setAlertsOpen((open) => !open);
        setFilterOpen(false);
        setSearchOpen(false);
        setSearchTerm("");
        setCalendarOpen(false);
        setDrawerOpen(false);
      },
    },
    {
      id: "filters",
      label: "Map layers",
      icon: SlidersHorizontal,
      active: filterOpen,
      onClick: () => {
        toggleFilter();
        setDrawerOpen(false);
      },
    },
    {
      id: "legend",
      label: "Legend",
      icon: Info,
      active: legendOpen,
      onClick: toggleFromRail(setLegendOpen),
    },
    { id: "measure", label: "Measure distance", icon: Ruler, soon: true },
    { id: "draw", label: "Draw on map", icon: PencilRuler, soon: true },
    {
      id: "summary",
      label: "Region at a glance",
      icon: ChartColumn,
      active: summaryOpen,
      onClick: toggleFromRail(setSummaryOpen),
    },
  ];
  const railBottom: RailItem[] = [
    { id: "help", label: "Support", icon: CircleHelp, soon: true },
    { id: "gift", label: "Donate", icon: Gift, soon: true },
  ];

  const renderRailItem = ({ id, label, icon: Icon, active, alert, soon, onClick }: RailItem) => (
    <li key={id}>
      <Button
        className={`rail-button${active ? " is-active" : ""}`}
        variant="ghost"
        aria-label={label}
        aria-pressed={onClick ? Boolean(active) : undefined}
        aria-disabled={soon || undefined}
        data-tooltip={soon ? `${label} (coming soon)` : label}
        data-tooltip-side="right"
        onClick={onClick}
      >
        <Icon />
        {alert && <span className="rail-notification-dot" aria-hidden="true" />}
        <span className="rail-button__label">{label}</span>
      </Button>
    </li>
  );

  return (
    <main
      className={`workspace-page${panelOpen ? " has-panel" : ""}${plannerOpen ? " has-planner" : ""}`}
      data-drawer={drawerOpen ? "open" : "closed"}
    >
      <OperationalMap
        region={region}
        visibleLayers={visibleLayers}
        searchTerm={searchTerm}
        selectedMarkerId={selectedMarker?.id ?? null}
        selectedArea={selectedArea}
        route={mapRoute}
        onSelectMarker={selectMarker}
        onSelectArea={selectArea}
        onActionsReady={setMapActions}
        onStatusChange={() => {}}
      />

      <Button
        className="menu-button"
        variant="ghost"
        size="icon"
        aria-label="Open navigation"
        aria-expanded={drawerOpen}
        onClick={() => setDrawerOpen(true)}
      >
        <Menu />
      </Button>
      <div className="rail-backdrop" onClick={() => setDrawerOpen(false)} aria-hidden="true" />

      <nav className="side-rail" aria-label="Workspace navigation">
        <div className="rail-drawer-head">
          <span className="rail-brand" aria-label="Atlas Intelligence">
            GI
          </span>
          <Button
            className="rail-close"
            variant="ghost"
            size="icon"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
          >
            <X />
          </Button>
        </div>
        <ul className="rail-group">{railTop.map(renderRailItem)}</ul>
        <ul className="rail-group rail-group--end">{railBottom.map(renderRailItem)}</ul>
      </nav>

      <section className="location-panel" aria-label="Map location and date">
        <div className="location-panel__heading">
          <div>
            <p className="eyebrow">Regional location</p>
            <h1>{region.name}</h1>
          </div>
          <div className="location-panel__meta">
            <span className="live-chip">Live</span>
            <span>{region.coordinatesLabel}</span>
          </div>
        </div>
        <div className="location-panel__toolbar">
          <Button
            className={`toolbar-icon${filterOpen ? " is-active" : ""}`}
            variant="ghost"
            size="icon"
            aria-label="Filter map markers"
            aria-pressed={filterOpen}
            onClick={toggleFilter}
            data-tooltip="Filter map markers"
            data-tooltip-side="bottom"
          >
            <Funnel />
          </Button>
          <Button
            className={`toolbar-icon${searchOpen ? " is-active" : ""}`}
            variant="ghost"
            size="icon"
            aria-label={searchOpen ? "Close search" : "Search places"}
            aria-pressed={searchOpen}
            onClick={toggleSearch}
            data-tooltip="Search places"
            data-tooltip-side="bottom"
          >
            <Search />
          </Button>
          <div className="date-stepper">
            <Button
              className="toolbar-icon"
              variant="ghost"
              size="icon"
              aria-label="Previous day"
              onClick={() => changeDate(-1)}
            >
              <ChevronLeft />
            </Button>
            <time
              className="date-stepper__value"
              dateTime={formatDateInput(displayDate)}
              aria-live="polite"
            >
              {formatMapDate(displayDate)}
            </time>
            <Button
              className="toolbar-icon"
              variant="ghost"
              size="icon"
              aria-label="Next day"
              onClick={() => changeDate(1)}
            >
              <ChevronRight />
            </Button>
          </div>
          <Button
            className={`toolbar-icon${calendarOpen ? " is-active" : ""}`}
            variant="ghost"
            size="icon"
            aria-label="Choose date"
            aria-expanded={calendarOpen}
            onClick={() => {
              setCalendarOpen((open) => !open);
              setFilterOpen(false);
              setSearchOpen(false);
            }}
            data-tooltip="Choose date"
            data-tooltip-side="bottom"
          >
            <CalendarDays />
          </Button>
        </div>

        {searchOpen && (
          <div className="search-stack">
            <label className="search-field">
              <Search aria-hidden="true" />
              <input
                autoFocus
                aria-label="Search regions, districts and reports"
                placeholder="Search a place or report"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.currentTarget.value)}
              />
              <Button
                className="search-clear"
                variant="ghost"
                size="icon"
                aria-label="Close search"
                onClick={toggleSearch}
              >
                <X />
              </Button>
            </label>
            <div className="menu-popover" aria-live="polite">
              {searchTerm.trim() ? (
                searchResults.length ? (
                  searchResults.map((result) => (
                    <Button
                      key={result.key}
                      className="menu-row"
                      variant="ghost"
                      onClick={result.pick}
                    >
                      <span>
                        <strong>{result.title}</strong>
                        <small>{result.meta}</small>
                      </span>
                      <ChevronRight />
                    </Button>
                  ))
                ) : (
                  <p className="menu-empty">
                    No places match “{searchTerm.trim()}”. Try a district or region name.
                  </p>
                )
              ) : (
                regions.map((candidate) => (
                  <Button
                    key={candidate.id}
                    className={`menu-row${candidate.id === regionId ? " is-current" : ""}`}
                    variant="ghost"
                    aria-current={candidate.id === regionId || undefined}
                    onClick={() => chooseRegion(candidate.id)}
                  >
                    <span>
                      <strong>{candidate.name}</strong>
                    </span>
                  </Button>
                ))
              )}
            </div>
          </div>
        )}

        {filterOpen && (
          <div className="menu-popover" role="group" aria-label="Visible map layers">
            {layerDetails.map(({ id, label }) => {
              const visible = visibleLayers.has(id);
              return (
                <Button
                  key={id}
                  className={`menu-row menu-row--layer layer--${id}${visible ? " is-visible" : ""}`}
                  variant="ghost"
                  aria-pressed={visible}
                  onClick={() => toggleLayer(id)}
                >
                  <span className="legend-dot" aria-hidden="true" />
                  <span className="menu-row__label">{label}</span>
                  <span className="menu-row__count">{layerCount(id)}</span>
                  <span className="menu-row__check">{visible && <Check />}</span>
                </Button>
              );
            })}
            <Button
              className="menu-row menu-row--link"
              variant="ghost"
              onClick={() => setVisibleLayers(allLayers)}
            >
              Show all layers
            </Button>
          </div>
        )}

        {calendarOpen && (
          <div className="menu-popover menu-popover--calendar">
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
          <div className="floating-panel__head">
            <h2 className="eyebrow">Recent activity</h2>
            <Button
              className="panel-close"
              variant="ghost"
              size="icon"
              aria-label="Close notifications"
              onClick={() => setAlertsOpen(false)}
            >
              <X />
            </Button>
          </div>
          <ul className="list-rows">
            {incidentsInRegion.slice(0, 3).map((marker) => (
              <li key={marker.id}>
                <button type="button" className="list-row" onClick={() => selectMarker(marker)}>
                  <span
                    className={`map-marker map-marker--${marker.kind} map-marker--static map-marker--small`}
                    aria-hidden="true"
                  />
                  <span>
                    <strong>{marker.label}</strong>
                    <small>
                      {marker.district} · {marker.ago}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="map-controls" aria-label="Map controls">
        <div className="map-controls__group">
          <Button
            className="map-control"
            variant="ghost"
            size="icon"
            aria-label="Zoom in"
            onClick={() => mapActions?.zoomIn()}
            data-tooltip="Zoom in"
            data-tooltip-side="left"
          >
            <Plus />
          </Button>
          <Button
            className="map-control"
            variant="ghost"
            size="icon"
            aria-label="Zoom out"
            onClick={() => mapActions?.zoomOut()}
            data-tooltip="Zoom out"
            data-tooltip-side="left"
          >
            <Minus />
          </Button>
        </div>
        <div className="map-controls__group">
          <Button
            className="map-control"
            variant="ghost"
            size="icon"
            aria-label={`Recenter on ${region.name}`}
            onClick={() => mapActions?.recenter()}
            data-tooltip="Recenter map"
            data-tooltip-side="left"
          >
            <Crosshair />
          </Button>
          <Button
            className="map-control"
            variant="ghost"
            size="icon"
            aria-label="Reset map rotation"
            onClick={() => mapActions?.northUp()}
            data-tooltip="Reset rotation"
            data-tooltip-side="left"
          >
            <Compass />
          </Button>
          <Button
            className={`map-control${baseMapOpen ? " is-active" : ""}`}
            variant="ghost"
            size="icon"
            aria-label="Base map"
            aria-expanded={baseMapOpen}
            onClick={() => setBaseMapOpen((open) => !open)}
            data-tooltip="Base map"
            data-tooltip-side="left"
          >
            <Layers />
          </Button>
        </div>
        {baseMapOpen && (
          <div className="menu-popover menu-popover--map-style" role="group" aria-label="Base map">
            <Button className="menu-row is-current" variant="ghost" aria-pressed="true">
              <span>
                <strong>Streets</strong>
              </span>
              <Check />
            </Button>
            <Button className="menu-row" variant="ghost" aria-pressed="false" disabled>
              <span>
                <strong>Satellite</strong>
                <small>Coming soon</small>
              </span>
            </Button>
          </div>
        )}
      </div>

      {selectedArea && (
        <AreaPanel
          area={selectedArea}
          onClose={() => setSelection(null)}
          onSelectMarker={selectMarker}
          onPlanRoute={() =>
            openPlanner({
              name: `${selectedArea.name}, ${region.name.split(",")[0]}`,
              coordinates: selectedArea.center,
            })
          }
        />
      )}
      {selectedMarker && isIncident(selectedMarker) && (
        <IncidentPanel
          marker={selectedMarker}
          avoided={avoided.has(selectedMarker.id)}
          onToggleAvoid={() =>
            setAvoided((current) => {
              const next = new Set(current);
              if (next.has(selectedMarker.id)) next.delete(selectedMarker.id);
              else next.add(selectedMarker.id);
              return next;
            })
          }
          onClose={() => setSelection(null)}
          onSelectMarker={selectMarker}
        />
      )}
      {selectedMarker && !isIncident(selectedMarker) && (
        <FacilityPanel
          marker={selectedMarker}
          onClose={() => setSelection(null)}
          onSelectMarker={selectMarker}
          onGetDirections={() =>
            openPlanner({
              name: selectedMarker.facility?.name ?? selectedMarker.label,
              coordinates: selectedMarker.coordinates,
            })
          }
        />
      )}
      {planner && (
        <RoutePlanner
          originName={routeOrigin.name}
          destinationName={planner.destination.name}
          options={routeOptions}
          activeId={planner.activeId}
          started={planner.started}
          onChoose={(id) =>
            setPlanner((current) => (current ? { ...current, activeId: id } : current))
          }
          onStart={() =>
            setPlanner((current) => (current ? { ...current, started: !current.started } : current))
          }
          onClose={closePlanner}
        />
      )}

      {(legendOpen || summaryOpen) && (
        <div className="info-stack">
          {legendOpen && (
            <ul className="layer-legend" aria-label="Visible layers">
              {layerDetails
                .filter(({ id }) => visibleLayers.has(id))
                .map(({ id, label }) => (
                  <li key={id} className={`layer--${id}`}>
                    <span className="legend-dot" aria-hidden="true" />
                    {label}
                  </li>
                ))}
            </ul>
          )}
          {summaryOpen && (
            <section className="region-summary" aria-label="Region at a glance">
              <header>
                <h2 className="eyebrow">Region at a glance</h2>
                <span>Last 24 hours</span>
              </header>
              <dl>
                <div>
                  <dd>{pad(incidentsInRegion.length + clusterTotal)}</dd>
                  <dt>Reported incidents</dt>
                </div>
                <div>
                  <dd>{pad(regionMarkers.filter((marker) => marker.kind === "police").length)}</dd>
                  <dt>Police stations</dt>
                </div>
                <div className="is-good">
                  <dd>{pad(regionMarkers.filter((marker) => marker.kind === "safe").length)}</dd>
                  <dt>Safe zones</dt>
                </div>
              </dl>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
