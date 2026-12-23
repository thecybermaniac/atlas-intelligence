import { useEffect, useRef, useState } from "react";
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  Marker as MapLibreMarker,
  MarkerOptions,
} from "maplibre-gl";

import {
  areas,
  layerOfKind,
  markerClusters,
  matchesQuery,
  NIGERIA_MAP_BOUNDS,
  operationalMarkers,
  type AreaIntel,
  type LayerId,
  type LngLat,
  type MarkerKind,
  type OperationalMarker,
  type Region,
  type RouteOption,
} from "@/lib/mock-operations";

const MAPTILER_KEY = "UplHE5jpdOvWotEqrw8f";
const MAP_STYLE = `https://api.maptiler.com/maps/dataviz-dark/style.json?key=${MAPTILER_KEY}`;
const MOBILE_BREAKPOINT = 700;
const LABEL_MIN_ZOOM = 10.5;

export type OperationalMapActions = {
  zoomIn: () => void;
  zoomOut: () => void;
  recenter: () => void;
  northUp: () => void;
  focusMarker: (marker: OperationalMarker) => void;
  focusArea: (area: AreaIntel) => void;
  focusRegion: (region: Region) => void;
  fitRoute: (path: LngLat[]) => void;
};

export type MapRoute = {
  options: RouteOption[];
  activeId: RouteOption["id"];
  origin: LngLat;
  destination: LngLat;
};

type OperationalMapProps = {
  region: Region;
  visibleLayers: ReadonlySet<LayerId>;
  searchTerm: string;
  selectedMarkerId: string | null;
  selectedArea: AreaIntel | null;
  route: MapRoute | null;
  onSelectMarker: (marker: OperationalMarker) => void;
  onSelectArea: (area: AreaIntel) => void;
  onActionsReady: (actions: OperationalMapActions | null) => void;
  onStatusChange: (status: "loading" | "ready" | "error") => void;
};

/* Lucide-style 24px paths so markers are plain DOM and need no React tree per pin. */
const SHIELD_PATH =
  '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>';

const markerIcons: Record<MarkerKind, string> = {
  crime:
    '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  traffic: '<path d="M10 4h4l4 14H6z"/><path d="M8.2 11h7.6M7 15h10"/><path d="M4 20h16"/>',
  police: SHIELD_PATH,
  hospital: '<path d="M12 5v14M5 12h14"/>',
  safe: `${SHIELD_PATH}<path d="m9 12 2 2 4-4"/>`,
  strategic:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
};

const PIN_ICON =
  '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>';

const svg = (inner: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;

function makeMarkerElement(marker: OperationalMarker) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = `map-marker map-marker--${marker.kind}`;
  element.setAttribute("aria-label", `${marker.label}, ${marker.district}`);
  element.dataset["tooltip"] = `${marker.label} · ${marker.district}`;
  element.innerHTML = svg(markerIcons[marker.kind]);
  return element;
}

function makeClusterElement(count: number, place: string) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = "map-cluster";
  element.textContent = String(count);
  element.setAttribute("aria-label", `${count} additional reports near ${place}`);
  element.dataset["tooltip"] = `${count} reports near ${place}`;
  return element;
}

function makeCard(title: string, meta: string, className: string) {
  const element = document.createElement("div");
  element.className = `map-card ${className}`;
  const heading = document.createElement("strong");
  heading.textContent = title;
  const detail = document.createElement("span");
  detail.textContent = meta;
  element.append(heading, detail);
  return element;
}

function makeRouteEndElement(kind: "origin" | "destination") {
  const element = document.createElement("div");
  element.className = `route-end route-end--${kind}`;
  element.innerHTML = kind === "origin" ? "<span></span>" : svg(PIN_ICON);
  return element;
}

type WaterLabel = { text: string; coordinates: LngLat; className: string };

const waterLabels: WaterLabel[] = [
  {
    text: "L A G O S   L A G O O N",
    coordinates: [3.4537, 6.5051],
    className: "map-label map-label--water",
  },
  {
    text: "ATLANTIC OCEAN",
    coordinates: [3.4529, 6.4161],
    className: "map-label map-label--ocean",
  },
];

type MapPaintProperty =
  "background-color" | "fill-color" | "line-color" | "text-color" | "text-halo-color";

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

/* MapLibre cannot parse oklch(), so resolve each CSS token to an rgb() string first. */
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
  return `rgb(${pixel[0] ?? 0}, ${pixel[1] ?? 0}, ${pixel[2] ?? 0})`;
}

function applyGiMapPalette(map: MapLibreMap) {
  mapPaintRules.forEach(({ layerId, property, token }) => {
    if (!map.getLayer(layerId)) return;
    map.setPaintProperty(layerId, property, getMapPaintColor(token));
  });
}

const emptyCollection = { type: "FeatureCollection" as const, features: [] };

function lineFeature(path: LngLat[], id: string) {
  return {
    type: "FeatureCollection" as const,
    features: [
      {
        type: "Feature" as const,
        properties: { id },
        geometry: { type: "LineString" as const, coordinates: path },
      },
    ],
  };
}

function areaFeature(area: AreaIntel | null) {
  if (!area) return emptyCollection;
  return {
    type: "FeatureCollection" as const,
    features: [
      {
        type: "Feature" as const,
        properties: { id: area.id },
        geometry: { type: "Polygon" as const, coordinates: [area.polygon] },
      },
    ],
  };
}

function isMarkerShown(marker: OperationalMarker, layers: ReadonlySet<LayerId>, query: string) {
  if (!layers.has(layerOfKind[marker.kind])) return false;
  return !query.trim() || matchesQuery(`${marker.label} ${marker.district}`, query);
}

type MarkerEntry = { marker: MapLibreMarker; data: OperationalMarker; element: HTMLElement };

export function OperationalMap({
  region,
  visibleLayers,
  searchTerm,
  selectedMarkerId,
  selectedArea,
  route,
  onSelectMarker,
  onSelectArea,
  onActionsReady,
  onStatusChange,
}: OperationalMapProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const overviewContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const overviewMapRef = useRef<MapLibreMap | null>(null);
  const libraryRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<MarkerEntry[]>([]);
  const clustersRef = useRef<Array<{ marker: MapLibreMarker; element: HTMLElement }>>([]);
  const labelMarkersRef = useRef<MapLibreMarker[]>([]);
  const cardMarkerRef = useRef<MapLibreMarker | null>(null);
  const areaCardRef = useRef<MapLibreMarker | null>(null);
  const routeMarkersRef = useRef<MapLibreMarker[]>([]);

  const regionRef = useRef(region);
  const layersRef = useRef(visibleLayers);
  const searchRef = useRef(searchTerm);
  const onSelectMarkerRef = useRef(onSelectMarker);
  const onSelectAreaRef = useRef(onSelectArea);
  const onActionsRef = useRef(onActionsReady);
  const onStatusRef = useRef(onStatusChange);
  regionRef.current = region;
  layersRef.current = visibleLayers;
  searchRef.current = searchTerm;

  useEffect(() => {
    onSelectMarkerRef.current = onSelectMarker;
    onSelectAreaRef.current = onSelectArea;
    onActionsRef.current = onActionsReady;
    onStatusRef.current = onStatusChange;
  }, [onSelectMarker, onSelectArea, onActionsReady, onStatusChange]);

  /* Create both maps once, after hydration. */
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

    const startZoom = () =>
      mapContainer.clientWidth < MOBILE_BREAKPOINT
        ? regionRef.current.mobileZoom
        : regionRef.current.zoom;

    void Promise.all([
      import("maplibre-gl"),
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
    ])
      .then(([maplibregl, workerUrl]) => {
        if (disposed) return;

        libraryRef.current = maplibregl;
        maplibregl.setWorkerUrl(workerUrl.default);
        map = new maplibregl.Map({
          container: mapContainer,
          style: MAP_STYLE,
          center: regionRef.current.center,
          zoom: startZoom(),
          minZoom: 5,
          maxZoom: 17,
          maxBounds: NIGERIA_MAP_BOUNDS,
          attributionControl: false,
          renderWorldCopies: false,
        });
        overviewMap = new maplibregl.Map({
          container: overviewContainer,
          style: MAP_STYLE,
          center: regionRef.current.center,
          zoom: 9.4,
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
              center: regionRef.current.center,
              zoom: startZoom(),
              bearing: 0,
              pitch: 0,
              duration: 650,
            }),
          northUp: () => map?.easeTo({ bearing: 0, pitch: 0, duration: 350 }),
          focusMarker: (marker) =>
            map?.flyTo({
              center: marker.coordinates,
              zoom: Math.max(map.getZoom(), 13.5),
              duration: 550,
            }),
          focusArea: (area) =>
            map?.flyTo({ center: area.center, zoom: Math.max(map.getZoom(), 13), duration: 600 }),
          focusRegion: (next) =>
            map?.flyTo({
              center: next.center,
              zoom: mapContainer.clientWidth < MOBILE_BREAKPOINT ? next.mobileZoom : next.zoom,
              duration: 900,
            }),
          fitRoute: (path) => {
            const first = path[0];
            if (!first || !map) return;
            const bounds = path.reduce(
              (box, point) => box.extend(point),
              new maplibregl.LngLatBounds(first, first),
            );
            const wide = mapContainer.clientWidth >= MOBILE_BREAKPOINT;
            map.fitBounds(bounds, {
              padding: wide ? { top: 120, bottom: 120, left: 140, right: 460 } : 80,
              duration: 700,
              maxZoom: 14,
            });
          },
        };
        onActionsRef.current(actions);

        let styleLoaded = false;
        const syncOverview = () => {
          if (!map || !overviewMap) return;
          overviewMap.jumpTo({ center: map.getCenter(), zoom: Math.max(map.getZoom() - 2.8, 3) });
        };
        const syncLabelVisibility = () => {
          if (!map) return;
          mapContainer.dataset["labels"] = map.getZoom() >= LABEL_MIN_ZOOM ? "on" : "off";
        };

        map.on("load", () => {
          const loadedMap = map;
          if (disposed || !loadedMap) return;
          applyGiMapPalette(loadedMap);
          styleLoaded = true;
          mapContainer
            .querySelectorAll(".maplibregl-ctrl [title]")
            .forEach((node) => node.removeAttribute("title"));

          /* Overlay layers: selected district, then the two route options. */
          loadedMap.addSource("selected-area", { type: "geojson", data: emptyCollection });
          loadedMap.addLayer({
            id: "selected-area-fill",
            type: "fill",
            source: "selected-area",
            paint: { "fill-color": getMapPaintColor("--ops-mint"), "fill-opacity": 0.14 },
          });
          loadedMap.addLayer({
            id: "selected-area-line",
            type: "line",
            source: "selected-area",
            paint: {
              "line-color": getMapPaintColor("--ops-mint"),
              "line-width": 1.6,
              "line-dasharray": [3, 2],
            },
          });
          (["fastest", "recommended"] as const).forEach((id) => {
            loadedMap.addSource(`route-${id}`, { type: "geojson", data: emptyCollection });
            loadedMap.addLayer({
              id: `route-${id}-casing`,
              type: "line",
              source: `route-${id}`,
              layout: { "line-cap": "round", "line-join": "round" },
              paint: {
                "line-color": getMapPaintColor("--ops-dark"),
                "line-width": 8,
                "line-opacity": 0,
              },
            });
            loadedMap.addLayer({
              id: `route-${id}`,
              type: "line",
              source: `route-${id}`,
              layout: { "line-cap": "round", "line-join": "round" },
              paint: {
                "line-color": getMapPaintColor(id === "recommended" ? "--ops-mint" : "--ops-amber"),
                "line-width": 4,
                "line-opacity": 0,
                ...(id === "fastest" ? { "line-dasharray": [2, 1.6] } : {}),
              },
            });
          });

          markersRef.current = operationalMarkers.map((data) => {
            const element = makeMarkerElement(data);
            element.addEventListener("click", () => onSelectMarkerRef.current(data));
            const marker = new maplibregl.Marker({
              element,
              anchor: "center",
            } satisfies MarkerOptions).setLngLat(data.coordinates);
            if (isMarkerShown(data, layersRef.current, searchRef.current)) marker.addTo(loadedMap);
            return { marker, data, element };
          });

          clustersRef.current = markerClusters.map((cluster) => {
            const element = makeClusterElement(cluster.count, cluster.place);
            element.addEventListener("click", () =>
              loadedMap.flyTo({
                center: cluster.coordinates,
                zoom: loadedMap.getZoom() + 1.6,
                duration: 500,
              }),
            );
            const marker = new maplibregl.Marker({ element, anchor: "center" }).setLngLat(
              cluster.coordinates,
            );
            return { marker, element };
          });

          labelMarkersRef.current = [
            ...waterLabels.map(({ text, coordinates, className }) => {
              const element = document.createElement("span");
              element.className = className;
              element.textContent = text;
              return new maplibregl.Marker({ element, anchor: "center" })
                .setLngLat(coordinates)
                .addTo(loadedMap);
            }),
          ];

          syncLabelVisibility();
          syncOverview();
          setStatus("ready");
          onStatusRef.current("ready");
        });

        map.on("zoom", syncLabelVisibility);

        /* Area names come from the basemap's own labels; clicking one opens that area. */
        const areaAtPoint = (point: { x: number; y: number }) => {
          if (!map || !styleLoaded) return undefined;
          const features = map.queryRenderedFeatures([
            [point.x - 14, point.y - 9],
            [point.x + 14, point.y + 9],
          ]);
          for (const feature of features) {
            if (feature.layer.type !== "symbol") continue;
            const props = feature.properties ?? {};
            const names = [props["name"], props["name:latin"], props["name_en"], props["name:en"]]
              .filter((value): value is string => typeof value === "string")
              .map((value) => value.trim().toLowerCase());
            const match = areas.find((area) => names.includes(area.name.toLowerCase()));
            if (match) return match;
          }
          return undefined;
        };
        let hoverFrame = 0;
        map.on("mousemove", (event) => {
          if (hoverFrame) return;
          const point = event.point;
          hoverFrame = requestAnimationFrame(() => {
            hoverFrame = 0;
            if (!map) return;
            map.getCanvas().style.cursor = areaAtPoint(point) ? "pointer" : "";
          });
        });
        map.on("click", (event) => {
          const area = areaAtPoint(event.point);
          if (area) onSelectAreaRef.current(area);
        });
        map.on("move", syncOverview);

        overviewMap.on("load", () => {
          if (!disposed && overviewMap) applyGiMapPalette(overviewMap);
        });

        const reportError = () => {
          if (!disposed && !styleLoaded) {
            setStatus("error");
            onStatusRef.current("error");
          }
        };
        map.on("error", reportError);
        overviewMap.on("error", reportError);

        resizeObserver = new ResizeObserver(() => {
          map?.resize();
          overviewMap?.resize();
        });
        resizeObserver.observe(mapContainer);
        resizeObserver.observe(overviewContainer);
      })
      .catch(() => {
        if (!disposed) {
          setStatus("error");
          onStatusRef.current("error");
        }
      });

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      markersRef.current.forEach(({ marker }) => marker.remove());
      clustersRef.current.forEach(({ marker }) => marker.remove());
      labelMarkersRef.current.forEach((marker) => marker.remove());
      routeMarkersRef.current.forEach((marker) => marker.remove());
      cardMarkerRef.current?.remove();
      areaCardRef.current?.remove();
      markersRef.current = [];
      clustersRef.current = [];
      labelMarkersRef.current = [];
      routeMarkersRef.current = [];
      cardMarkerRef.current = null;
      areaCardRef.current = null;
      map?.remove();
      overviewMap?.remove();
      mapRef.current = null;
      overviewMapRef.current = null;
      libraryRef.current = null;
      onActionsRef.current(null);
    };
  }, []);

  /* Show only the layers and search matches that are switched on. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    markersRef.current.forEach(({ marker, data }) => {
      if (isMarkerShown(data, visibleLayers, searchTerm)) marker.addTo(map);
      else marker.remove();
    });
    const clustersVisible = visibleLayers.has("incidents") && !searchTerm.trim();
    clustersRef.current.forEach(({ marker }) => {
      if (clustersVisible) marker.addTo(map);
      else marker.remove();
    });
  }, [visibleLayers, searchTerm, status]);

  /* Highlight the chosen marker and show its callout. */
  useEffect(() => {
    const map = mapRef.current;
    const library = libraryRef.current;
    if (!map || !library || status !== "ready") return;

    markersRef.current.forEach(({ element, data }) =>
      element.classList.toggle("is-selected", data.id === selectedMarkerId),
    );
    cardMarkerRef.current?.remove();
    cardMarkerRef.current = null;

    const entry = markersRef.current.find(({ data }) => data.id === selectedMarkerId);
    if (!entry) return;
    const card = makeCard(
      entry.data.label,
      `${entry.data.district} · ${entry.data.ago}`,
      "map-card--incident",
    );
    cardMarkerRef.current = new library.Marker({
      element: card,
      anchor: "bottom",
      offset: [0, -30],
    })
      .setLngLat(entry.data.coordinates)
      .addTo(map);
  }, [selectedMarkerId, status]);

  /* Outline the chosen district. */
  useEffect(() => {
    const map = mapRef.current;
    const library = libraryRef.current;
    if (!map || !library || status !== "ready") return;

    (map.getSource("selected-area") as GeoJSONSource | undefined)?.setData(
      areaFeature(selectedArea),
    );
    areaCardRef.current?.remove();
    areaCardRef.current = null;
    if (!selectedArea) return;

    const card = makeCard(
      selectedArea.name,
      `${selectedArea.lga} · Geographical area`,
      "map-card--area",
    );
    const top = selectedArea.polygon.reduce((max, point) => (point[1] > max ? point[1] : max), -90);
    areaCardRef.current = new library.Marker({ element: card, anchor: "bottom", offset: [0, -8] })
      .setLngLat([selectedArea.center[0], top])
      .addTo(map);
  }, [selectedArea, status]);

  /* Draw the route options and their end points. */
  useEffect(() => {
    const map = mapRef.current;
    const library = libraryRef.current;
    if (!map || !library || status !== "ready") return;

    routeMarkersRef.current.forEach((marker) => marker.remove());
    routeMarkersRef.current = [];

    (["fastest", "recommended"] as const).forEach((id) => {
      const option = route?.options.find((candidate) => candidate.id === id);
      (map.getSource(`route-${id}`) as GeoJSONSource | undefined)?.setData(
        option ? lineFeature(option.path, id) : emptyCollection,
      );
      const active = route?.activeId === id;
      map.setPaintProperty(`route-${id}`, "line-opacity", option ? (active ? 1 : 0.5) : 0);
      map.setPaintProperty(`route-${id}-casing`, "line-opacity", option && active ? 0.7 : 0);
      map.setPaintProperty(`route-${id}`, "line-width", active ? 4.5 : 3);
    });

    if (!route) return;
    routeMarkersRef.current = [
      new library.Marker({ element: makeRouteEndElement("origin"), anchor: "center" })
        .setLngLat(route.origin)
        .addTo(map),
      new library.Marker({ element: makeRouteEndElement("destination"), anchor: "bottom" })
        .setLngLat(route.destination)
        .addTo(map),
    ];
  }, [route, status]);

  return (
    <div
      className="operational-map"
      data-map-status={status}
      aria-label={`Interactive operational map of ${region.name}`}
    >
      <div ref={mapContainerRef} className="operational-map__canvas" data-labels="on" />
      <div className="map-loading" role="status">
        <span className="map-loading__dot" />
        <span>{status === "error" ? "Map tiles unavailable" : "Loading map"}</span>
      </div>
      <div className="map-overview" aria-label={`${region.overviewLabel} overview`}>
        <div className="map-overview__frame">
          <div ref={overviewContainerRef} className="map-overview__canvas" />
          <div className="map-overview__extent" aria-hidden="true" />
        </div>
        <span className="map-overview__label">{region.overviewLabel}</span>
      </div>
    </div>
  );
}
