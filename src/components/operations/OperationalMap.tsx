import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";

import {
  NIGERIA_MAP_BOUNDS,
  NIGERIA_MAP_CENTER,
  operationalIncidents,
  type IncidentCategory,
  type OperationalIncident,
} from "@/lib/mock-operations";

const MAPTILER_KEY = "UplHE5jpdOvWotEqrw8f";
const MAP_STYLE = `https://api.maptiler.com/maps/dataviz-dark/style.json?key=${MAPTILER_KEY}`;

export type OperationalMapActions = {
  zoomIn: () => void;
  zoomOut: () => void;
  recenter: () => void;
  northUp: () => void;
  focusIncident: (incident: OperationalIncident) => void;
};

type OperationalMapProps = {
  visibleCategories: ReadonlySet<IncidentCategory>;
  searchTerm: string;
  onSelectIncident: (incident: OperationalIncident | null) => void;
  onActionsReady: (actions: OperationalMapActions | null) => void;
  onStatusChange: (status: "loading" | "ready" | "error") => void;
};

const markerIcons: Record<IncidentCategory, string> = {
  hazard:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 22 20H2L12 3Z"/><path d="M12 9v5m0 3h.01"/></svg>',
  medical:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  security:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 7 3v5c0 4.7-2.8 7.8-7 10-4.2-2.2-7-5.3-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
  team:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 7 3v5c0 4.7-2.8 7.8-7 10-4.2-2.2-7-5.3-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
};

function makeIncidentMarker(incident: OperationalIncident) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = `incident-marker incident-marker--${incident.category}`;
  element.setAttribute("aria-label", `${incident.label}, ${incident.district}`);
  element.title = `${incident.label} · ${incident.district}`;
  element.innerHTML = markerIcons[incident.category];
  return element;
}

function makeClusterMarker() {
  const element = document.createElement("button");
  element.type = "button";
  element.className = "incident-cluster";
  element.textContent = "8";
  element.setAttribute("aria-label", "8 additional reports near Yaba");
  element.title = "8 reports near Yaba";
  return element;
}

type MapPaintProperty =
  | "background-color"
  | "fill-color"
  | "line-color"
  | "text-color"
  | "text-halo-color";

const mapPaintRules: Array<{ layerId: string; property: MapPaintProperty; token: string }> = [
  { layerId: "Background", property: "background-color", token: "--ops-map-water" },
  { layerId: "Residential", property: "fill-color", token: "--ops-map-land" },
  { layerId: "Landcover", property: "fill-color", token: "--ops-map-landcover" },
  { layerId: "Forest", property: "fill-color", token: "--ops-map-landcover" },
  { layerId: "Stadium", property: "fill-color", token: "--ops-map-landcover" },
  { layerId: "Cemetery", property: "fill-color", token: "--ops-map-land" },
  { layerId: "River", property: "line-color", token: "--ops-map-waterway" },
  { layerId: "Water shadow", property: "fill-color", token: "--ops-map-water-shadow" },
  { layerId: "Water", property: "fill-color", token: "--ops-map-water" },
  { layerId: "Aeroway", property: "line-color", token: "--ops-map-road-muted" },
  { layerId: "Tunnel outline", property: "line-color", token: "--ops-map-road-outline" },
  { layerId: "Tunnel path", property: "line-color", token: "--ops-map-road-muted" },
  { layerId: "Tunnel", property: "line-color", token: "--ops-map-road" },
  { layerId: "Railway tunnel", property: "line-color", token: "--ops-map-road-outline" },
  { layerId: "Railway tunnel dash", property: "line-color", token: "--ops-map-road-muted" },
  { layerId: "Pier", property: "fill-color", token: "--ops-map-land" },
  { layerId: "Pier road", property: "line-color", token: "--ops-map-road-muted" },
  { layerId: "Bridge", property: "fill-color", token: "--ops-map-landcover" },
  { layerId: "Road network outline", property: "line-color", token: "--ops-map-road-outline" },
  { layerId: "Road network", property: "line-color", token: "--ops-map-road" },
  { layerId: "Path outline", property: "line-color", token: "--ops-map-road-outline" },
  { layerId: "Path minor", property: "line-color", token: "--ops-map-road-muted" },
  { layerId: "Path", property: "line-color", token: "--ops-map-road-muted" },
  { layerId: "Railway", property: "line-color", token: "--ops-map-road-muted" },
  { layerId: "Railway dash", property: "line-color", token: "--ops-map-road" },
  { layerId: "Building", property: "fill-color", token: "--ops-map-landuse" },
  { layerId: "Building top", property: "fill-color", token: "--ops-map-landuse" },
  { layerId: "Other border", property: "line-color", token: "--ops-map-border" },
  { layerId: "Other border dash", property: "line-color", token: "--ops-map-border" },
  { layerId: "Disputed border", property: "line-color", token: "--ops-map-border" },
  { layerId: "Country border", property: "line-color", token: "--ops-map-border" },
  { layerId: "Road labels", property: "text-color", token: "--ops-map-label" },
  { layerId: "Road labels", property: "text-halo-color", token: "--ops-map-water-shadow" },
];

function getMapPaintColor(token: string) {
  const color = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (!color) return color;

  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context) return color;

  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const pixel = context.getImageData(0, 0, 1, 1).data;
  const red = pixel[0] ?? 0;
  const green = pixel[1] ?? 0;
  const blue = pixel[2] ?? 0;
  return `rgb(${red}, ${green}, ${blue})`;
}

function applyNigeriaMapPalette(map: MapLibreMap) {
  mapPaintRules.forEach(({ layerId, property, token }) => {
    if (!map.getLayer(layerId)) return;
    map.setPaintProperty(layerId, property, getMapPaintColor(token));
  });
}

export function OperationalMap({
  visibleCategories,
  searchTerm,
  onSelectIncident,
  onActionsReady,
  onStatusChange,
}: OperationalMapProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const overviewContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const overviewMapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Array<{ marker: MapLibreMarker; incident: OperationalIncident }>>([]);
  const clusterRef = useRef<MapLibreMarker | null>(null);
  const visibleCategoriesRef = useRef(visibleCategories);
  const searchTermRef = useRef(searchTerm);
  const onSelectRef = useRef(onSelectIncident);
  const onActionsRef = useRef(onActionsReady);
  const onStatusRef = useRef(onStatusChange);
  visibleCategoriesRef.current = visibleCategories;
  searchTermRef.current = searchTerm;

  useEffect(() => {
    onSelectRef.current = onSelectIncident;
  }, [onSelectIncident]);

  useEffect(() => {
    onActionsRef.current = onActionsReady;
  }, [onActionsReady]);

  useEffect(() => {
    onStatusRef.current = onStatusChange;
  }, [onStatusChange]);

  useEffect(() => {
    const mapContainer = mapContainerRef.current;
    const overviewContainer = overviewContainerRef.current;
    if (!mapContainer || !overviewContainer) return;

    let disposed = false;
    let map: MapLibreMap | null = null;
    let overviewMap: MapLibreMap | null = null;
    let resizeObserver: ResizeObserver | null = null;
    setStatus("loading");
    onStatusRef.current("loading");

    void Promise.all([
      import("maplibre-gl"),
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
    ]).then(([maplibregl, workerUrl]) => {
      if (disposed) return;

      maplibregl.setWorkerUrl(workerUrl.default);
      map = new maplibregl.Map({
        container: mapContainer,
        style: MAP_STYLE,
        center: NIGERIA_MAP_CENTER,
        zoom: mapContainer.clientWidth < 700 ? 5.2 : 6.15,
        minZoom: 5,
        maxZoom: 17,
        maxBounds: NIGERIA_MAP_BOUNDS,
        attributionControl: false,
        renderWorldCopies: false,
      });
      overviewMap = new maplibregl.Map({
        container: overviewContainer,
        style: MAP_STYLE,
        center: NIGERIA_MAP_CENTER,
        zoom: 4.65,
        interactive: false,
        attributionControl: false,
        renderWorldCopies: false,
      });
      mapRef.current = map;
      overviewMapRef.current = overviewMap;

      map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
      const actions: OperationalMapActions = {
        zoomIn: () => map?.zoomIn({ duration: 250 }),
        zoomOut: () => map?.zoomOut({ duration: 250 }),
        recenter: () =>
          map?.flyTo({
            center: NIGERIA_MAP_CENTER,
            zoom: mapContainer.clientWidth < 700 ? 5.2 : 6.15,
            duration: 650,
          }),
        northUp: () => map?.easeTo({ bearing: 0, pitch: 0, duration: 350 }),
        focusIncident: (incident) =>
          map?.flyTo({ center: incident.coordinates, zoom: 13, duration: 550 }),
      };
      onActionsRef.current(actions);

      let styleLoaded = false;
      map.on("load", () => {
        const loadedMap = map;
        if (disposed || !loadedMap) return;
        applyNigeriaMapPalette(loadedMap);
        styleLoaded = true;
        setStatus("ready");
        onStatusRef.current("ready");
        markersRef.current = operationalIncidents.map((incident) => {
          const element = makeIncidentMarker(incident);
          element.addEventListener("click", () => onSelectRef.current(incident));
          const marker = new maplibregl.Marker({ element, anchor: "center" }).setLngLat(
            incident.coordinates,
          );
          const matchesSearch =
            !searchTermRef.current ||
            `${incident.label} ${incident.district}`
              .toLowerCase()
              .includes(searchTermRef.current.toLowerCase());
          if (visibleCategoriesRef.current.has(incident.category) && matchesSearch) {
            marker.addTo(loadedMap);
          }
          return {
            marker,
            incident,
          };
        });
        const cluster = new maplibregl.Marker({ element: makeClusterMarker(), anchor: "center" }).setLngLat([
          3.354, 6.549,
        ]);
        if (visibleCategoriesRef.current.size > 0 && !searchTermRef.current) cluster.addTo(loadedMap);
        clusterRef.current = cluster;
      });

      overviewMap.on("load", () => {
        const loadedOverviewMap = overviewMap;
        if (disposed || !loadedOverviewMap) return;
        applyNigeriaMapPalette(loadedOverviewMap);
      });

      map.on("error", () => {
        if (!disposed && !styleLoaded) {
          setStatus("error");
          onStatusRef.current("error");
        }
      });

      overviewMap.on("error", () => {
        if (!disposed && !styleLoaded) {
          setStatus("error");
          onStatusRef.current("error");
        }
      });

      resizeObserver = new ResizeObserver(() => {
        map?.resize();
        overviewMap?.resize();
      });
      resizeObserver.observe(mapContainer);
      resizeObserver.observe(overviewContainer);
    }).catch(() => {
      if (!disposed) {
        setStatus("error");
        onStatusRef.current("error");
      }
    });

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current = [];
      clusterRef.current?.remove();
      clusterRef.current = null;
      map?.remove();
      overviewMap?.remove();
      mapRef.current = null;
      overviewMapRef.current = null;
      onActionsRef.current(null);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach(({ marker, incident }) => {
      const matchesSearch =
        !searchTerm ||
        `${incident.label} ${incident.district}`.toLowerCase().includes(searchTerm.toLowerCase());
      if (visibleCategories.has(incident.category) && matchesSearch) marker.addTo(map);
      else marker.remove();
    });
    const cluster = clusterRef.current;
    if (!cluster) return;
    if (visibleCategories.size > 0 && !searchTerm.trim()) cluster.addTo(map);
    else cluster.remove();
  }, [visibleCategories, searchTerm]);

  return (
    <div className="operational-map" data-map-status={status} aria-label="Interactive operational map of Nigeria">
      <div ref={mapContainerRef} className="operational-map__canvas" />
      <div className="map-loading" aria-live="polite">
        <span className="map-loading__dot" />
        <span>{status === "error" ? "Map tiles unavailable" : "Loading Nigeria map"}</span>
      </div>
      <div className="map-overview" aria-label="Nigeria coverage overview">
        <div ref={overviewContainerRef} className="map-overview__canvas" />
        <div className="map-overview__viewport" aria-hidden="true" />
        <span className="map-overview__label">Nigeria coverage</span>
      </div>
    </div>
  );
}