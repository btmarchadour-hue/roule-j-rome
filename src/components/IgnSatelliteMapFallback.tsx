import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { GpsWaterlineLog } from '../types';
import {
  BAY_STRICT_BOUNDS,
  CadreMapOverlayGeometry,
  LatLngBoundsBox,
  LatLngPoint,
} from '../utils/beachMapGeometry';

export type FallbackMapTypeChoice = 'satellite' | 'hybrid' | 'roadmap';

export interface FallbackCameraCommand {
  id: number;
  center?: LatLngPoint;
  zoom?: number;
  fitBounds?: LatLngBoundsBox;
  fitPoints?: LatLngPoint[];
}

export interface FallbackCadrePin {
  key: string;
  short: string;
  label: string;
  color: string;
  lat: number;
  lng: number;
}

export interface FallbackProbePoint {
  lat: number;
  lng: number;
}

interface IgnSatelliteMapFallbackProps {
  mapTypeId: FallbackMapTypeChoice;
  lockedBounds: LatLngBoundsBox;
  isViewLocked: boolean;
  cameraCommand: FallbackCameraCommand | null;
  showSoftSand: boolean;
  softSandPolygon: LatLngPoint[];
  showUsableBand: boolean;
  usableBandPolygon: LatLngPoint[];
  showWaterlines: boolean;
  deltaBandPolygon: LatLngPoint[];
  isSurcote: boolean;
  shomWaterlinePath: LatLngPoint[];
  realWaterlinePath: LatLngPoint[];
  showDuneLine: boolean;
  focusedDunePath: LatLngPoint[];
  showJeromeLimit: boolean;
  jeromeLimitPath: LatLngPoint[];
  showCadreOverlay: boolean;
  cadreOverlay: CadreMapOverlayGeometry | null;
  cadrePins: FallbackCadrePin[];
  cadreKey: 'jerome' | 'mairie';
  showGpsLogs: boolean;
  visibleGpsLogs: GpsWaterlineLog[];
  selectedLogId: string | null;
  dateStr: string;
  probePoint: FallbackProbePoint | null;
  onMapClick: (lat: number, lng: number) => void;
  onSelectLog: (logId: string) => void;
  onSelectCadrePin: (pin: { label: string; detail: string; position: LatLngPoint }) => void;
}

const IGN_ORTHO_URL =
  'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';

const IGN_PLAN_URL =
  'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';

const IGN_ROADS_OVERLAY_URL =
  'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=TRANSPORTNETWORKS.ROADS&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';

function toLeafletCoords(pts: LatLngPoint[]): [number, number][] {
  return pts.map(p => [p.lat, p.lng]);
}

function toLeafletBounds(box: LatLngBoundsBox): L.LatLngBoundsExpression {
  return [
    [box.south, box.west],
    [box.north, box.east],
  ];
}

export const IgnSatelliteMapFallback: React.FC<IgnSatelliteMapFallbackProps> = ({
  mapTypeId,
  lockedBounds,
  isViewLocked,
  cameraCommand,
  showSoftSand,
  softSandPolygon,
  showUsableBand,
  usableBandPolygon,
  showWaterlines,
  deltaBandPolygon,
  isSurcote,
  shomWaterlinePath,
  realWaterlinePath,
  showDuneLine,
  focusedDunePath,
  showJeromeLimit,
  jeromeLimitPath,
  showCadreOverlay,
  cadreOverlay,
  cadrePins,
  cadreKey,
  showGpsLogs,
  visibleGpsLogs,
  selectedLogId,
  dateStr,
  probePoint,
  onMapClick,
  onSelectLog,
  onSelectCadrePin,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const overlayLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const zoomControlRef = useRef<L.Control.Zoom | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const onSelectLogRef = useRef(onSelectLog);
  const onSelectCadrePinRef = useRef(onSelectCadrePin);

  onMapClickRef.current = onMapClick;
  onSelectLogRef.current = onSelectLog;
  onSelectCadrePinRef.current = onSelectCadrePin;

  // 1. Initialisation unique de la carte Leaflet (fond IGN Geoplateforme, sans clé API)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 14,
      maxZoom: 19,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      maxBounds: toLeafletBounds(BAY_STRICT_BOUNDS),
      maxBoundsViscosity: 0.65,
    });

    const baseGroup = L.layerGroup().addTo(map);
    const overlayGroup = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onMapClickRef.current(e.latlng.lat, e.latlng.lng);
    });

    map.fitBounds(toLeafletBounds(lockedBounds), { padding: [16, 16], animate: false });

    mapRef.current = map;
    baseLayerGroupRef.current = baseGroup;
    overlayLayerGroupRef.current = overlayGroup;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      baseLayerGroupRef.current = null;
      overlayLayerGroupRef.current = null;
      zoomControlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Fond de carte IGN (Satellite Ortho 20cm / Hybride / Plan IGN v2)
  useEffect(() => {
    const baseGroup = baseLayerGroupRef.current;
    if (!baseGroup) return;
    baseGroup.clearLayers();

    if (mapTypeId === 'roadmap') {
      L.tileLayer(IGN_PLAN_URL, {
        attribution: '© IGN Géoplateforme (Plan IGN)',
        maxNativeZoom: 18,
        maxZoom: 19,
      }).addTo(baseGroup);
    } else {
      L.tileLayer(IGN_ORTHO_URL, {
        attribution: '© IGN Géoplateforme (BD Ortho 20 cm)',
        maxNativeZoom: 19,
        maxZoom: 19,
      }).addTo(baseGroup);

      if (mapTypeId === 'hybrid') {
        L.tileLayer(IGN_ROADS_OVERLAY_URL, {
          maxNativeZoom: 18,
          maxZoom: 19,
          opacity: 0.78,
        }).addTo(baseGroup);
      }
    }
  }, [mapTypeId]);

  // 3. Verrouillage / déverrouillage de la vue et cadrage automatique
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (isViewLocked) {
      map.dragging.disable();
      map.touchZoom.disable();
      map.doubleClickZoom.disable();
      map.scrollWheelZoom.disable();
      map.boxZoom.disable();
      map.keyboard.disable();
      if (zoomControlRef.current) {
        map.removeControl(zoomControlRef.current);
        zoomControlRef.current = null;
      }
      map.fitBounds(toLeafletBounds(lockedBounds), { padding: [16, 16], animate: false });
    } else {
      map.dragging.enable();
      map.touchZoom.enable();
      map.doubleClickZoom.enable();
      map.scrollWheelZoom.enable();
      map.boxZoom.enable();
      map.keyboard.enable();
      if (!zoomControlRef.current) {
        zoomControlRef.current = L.control.zoom({ position: 'bottomright' }).addTo(map);
      }
    }
  }, [isViewLocked, lockedBounds]);

  // 4. Commandes caméra ponctuelles (changement de secteur, centrage sur relevés GPS)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cameraCommand) return;

    if (cameraCommand.fitBounds) {
      map.fitBounds(toLeafletBounds(cameraCommand.fitBounds), {
        padding: [18, 18],
        animate: true,
      });
      return;
    }
    if (cameraCommand.fitPoints && cameraCommand.fitPoints.length >= 2) {
      const bounds = L.latLngBounds(toLeafletCoords(cameraCommand.fitPoints));
      map.fitBounds(bounds, { padding: [36, 36], animate: true });
      return;
    }
    if (cameraCommand.center) {
      map.setView(
        [cameraCommand.center.lat, cameraCommand.center.lng],
        cameraCommand.zoom ?? map.getZoom(),
        { animate: true }
      );
    }
  }, [cameraCommand]);

  // 5. Rendu des calques vectoriels (sable mou, piste utile, lignes d'eau, cadre, points GPS, sonde)
  useEffect(() => {
    const group = overlayLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (showSoftSand && softSandPolygon.length >= 3) {
      L.polygon(toLeafletCoords(softSandPolygon), {
        color: '#f59e0b',
        opacity: 0.95,
        weight: 1.8,
        fillColor: '#f59e0b',
        fillOpacity: 0.22,
        interactive: false,
      }).addTo(group);
    }

    if (showUsableBand && usableBandPolygon.length >= 3) {
      L.polygon(toLeafletCoords(usableBandPolygon), {
        color: '#22c55e',
        opacity: 0.85,
        weight: 1.8,
        fillColor: '#22c55e',
        fillOpacity: 0.2,
        interactive: false,
      }).addTo(group);
    }

    if (showWaterlines && deltaBandPolygon.length >= 3) {
      L.polygon(toLeafletCoords(deltaBandPolygon), {
        color: isSurcote ? '#ea580c' : '#059669',
        opacity: 0.9,
        weight: 1.2,
        fillColor: isSurcote ? '#f97316' : '#10b981',
        fillOpacity: 0.32,
        interactive: false,
      }).addTo(group);
    }

    if (showCadreOverlay && cadreOverlay) {
      if (cadreOverlay.corridorPolygon.length >= 3) {
        L.polygon(toLeafletCoords(cadreOverlay.corridorPolygon), {
          color: '#7c3aed',
          opacity: 0.9,
          weight: 2,
          fillColor: '#8b5cf6',
          fillOpacity: 0.1,
          interactive: false,
        }).addTo(group);
      }
      if (cadreOverlay.duneBaseline.length >= 2) {
        L.polyline(toLeafletCoords(cadreOverlay.duneBaseline), {
          color: '#a855f7',
          opacity: 0.95,
          weight: 3,
          interactive: false,
        }).addTo(group);
      }
      if (cadreOverlay.leftBoundaryRay.length >= 2) {
        L.polyline(toLeafletCoords(cadreOverlay.leftBoundaryRay), {
          color: '#7c3aed',
          opacity: 0.9,
          weight: 2.5,
          interactive: false,
        }).addTo(group);
      }
      if (cadreOverlay.rightBoundaryRay.length >= 2) {
        L.polyline(toLeafletCoords(cadreOverlay.rightBoundaryRay), {
          color: '#7c3aed',
          opacity: 0.9,
          weight: 2.5,
          interactive: false,
        }).addTo(group);
      }
    }

    if (showDuneLine && focusedDunePath.length >= 2) {
      L.polyline(toLeafletCoords(focusedDunePath), {
        color: '#84cc16',
        opacity: 0.95,
        weight: 3,
        interactive: false,
      }).addTo(group);
    }

    if (showWaterlines && shomWaterlinePath.length >= 2) {
      L.polyline(toLeafletCoords(shomWaterlinePath), {
        color: '#facc15',
        opacity: 0.95,
        weight: 3,
        dashArray: '8 8',
        interactive: false,
      }).addTo(group);
    }

    if (showWaterlines && realWaterlinePath.length >= 2) {
      L.polyline(toLeafletCoords(realWaterlinePath), {
        color: '#0ea5e9',
        opacity: 0.95,
        weight: 3.2,
        interactive: false,
      }).addTo(group);
    }

    if (showJeromeLimit && jeromeLimitPath.length >= 2) {
      L.polyline(toLeafletCoords(jeromeLimitPath), {
        color: '#ef4444',
        opacity: 0.95,
        weight: 2.5,
        dashArray: '6 7',
        interactive: false,
      }).addTo(group);
    }

    if (showCadreOverlay) {
      for (const pin of cadrePins) {
        const icon = L.divIcon({
          className: '',
          iconSize: [28, 22],
          iconAnchor: [14, 11],
          html: `<div style="display:inline-flex;align-items:center;justify-content:center;padding:2px 6px;border-radius:6px;background:${pin.color};color:#fff;font-size:11px;font-weight:900;border:2px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,0.45);cursor:pointer;white-space:nowrap;">${pin.short}</div>`,
        });
        const marker = L.marker([pin.lat, pin.lng], { icon, title: pin.label }).addTo(group);
        marker.on('click', (ev: L.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(ev);
          onSelectCadrePinRef.current({
            label: pin.label,
            detail: `${pin.lat.toFixed(5)}°, ${pin.lng.toFixed(5)}° · Profil ${cadreKey === 'jerome' ? 'Jérôme' : 'Mairie'}`,
            position: { lat: pin.lat, lng: pin.lng },
          });
        });
      }
    }

    if (showGpsLogs) {
      for (const log of visibleGpsLogs) {
        const isSelected = selectedLogId === log.id;
        const isSameDay = log.dateStr === dateStr;
        const markerBg =
          log.rawSurcoteCm >= 10 ? '#ea580c' : log.rawSurcoteCm <= -10 ? '#059669' : '#0284c7';
        const size = isSelected ? 18 : isSameDay ? 15 : 12;
        const border = isSelected ? '3px solid #fef08a' : '2px solid #ffffff';

        const icon = L.divIcon({
          className: '',
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
          html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${markerBg};border:${border};box-shadow:0 2px 6px rgba(15,23,42,0.55);cursor:pointer;box-sizing:border-box;"></div>`,
        });
        const marker = L.marker([log.latitude, log.longitude], {
          icon,
          title: `Relevé GPS ${log.dateStr} ${log.timeStr}`,
        }).addTo(group);
        marker.on('click', (ev: L.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(ev);
          onSelectLogRef.current(log.id);
        });

        if (
          log.upperLimitLat != null &&
          log.upperLimitLon != null &&
          Number.isFinite(log.upperLimitLat) &&
          Number.isFinite(log.upperLimitLon)
        ) {
          const highIcon = L.divIcon({
            className: '',
            iconSize: [12, 12],
            iconAnchor: [6, 6],
            html: `<div style="width:12px;height:12px;border-radius:3px;background:#d97706;border:2px solid #ffffff;box-shadow:0 2px 5px rgba(15,23,42,0.5);cursor:pointer;box-sizing:border-box;"></div>`,
          });
          const highMarker = L.marker([log.upperLimitLat, log.upperLimitLon], {
            icon: highIcon,
            title: `Laisse PM GPS ${log.dateStr}`,
          }).addTo(group);
          highMarker.on('click', (ev: L.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(ev);
            onSelectLogRef.current(log.id);
          });
        }
      }
    }

    if (probePoint) {
      const probeIcon = L.divIcon({
        className: '',
        iconSize: [14, 14],
        iconAnchor: [7, 7],
        html: `<div style="width:14px;height:14px;border-radius:50%;background:#0f172a;border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.5);box-sizing:border-box;"></div>`,
      });
      L.marker([probePoint.lat, probePoint.lng], {
        icon: probeIcon,
        title: 'Point mesuré',
        interactive: false,
      }).addTo(group);
    }
  }, [
    showSoftSand,
    softSandPolygon,
    showUsableBand,
    usableBandPolygon,
    showWaterlines,
    deltaBandPolygon,
    isSurcote,
    shomWaterlinePath,
    realWaterlinePath,
    showDuneLine,
    focusedDunePath,
    showJeromeLimit,
    jeromeLimitPath,
    showCadreOverlay,
    cadreOverlay,
    cadrePins,
    cadreKey,
    showGpsLogs,
    visibleGpsLogs,
    selectedLogId,
    dateStr,
    probePoint,
  ]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        background: '#0f172a',
        zIndex: 1,
      }}
    />
  );
};
