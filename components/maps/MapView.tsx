"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { PUNJAB_CENTER } from "@/lib/data/punjab-districts";
import { ApiComplaint } from "@/lib/store";
import { District, IssueCategory } from "@/lib/types";
import { getCategoryColor } from "@/lib/utils";

interface MapViewProps {
  center?: [number, number];
  zoom?: number;
  height?: string;
  complaints?: ApiComplaint[];
  districts?: District[];
  selectedLocation?: [number, number] | null;
  interactive?: boolean;
  onLocationSelect?: (lat: number, lng: number) => void;
  onMarkerClick?: (complaint: ApiComplaint) => void;
  onDistrictClick?: (district: District) => void;
}

export function MapView({
  center = PUNJAB_CENTER,
  zoom = 8,
  height = "360px",
  complaints = [],
  districts = [],
  selectedLocation = null,
  interactive = false,
  onLocationSelect,
  onMarkerClick,
  onDistrictClick,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const onSelectRef = useRef(onLocationSelect);
  useEffect(() => {
    onSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  useEffect(() => {
    let active = true;

    async function initMap() {
      const L = (await import("leaflet")).default;
      if (!active || !containerRef.current) return;

      if (!mapRef.current) {
        const initialCenter = selectedLocation || center;
        const initialZoom = selectedLocation ? Math.max(zoom, 13) : zoom;
        const map = L.map(containerRef.current, {
          center: initialCenter,
          zoom: initialZoom,
          scrollWheelZoom: false,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors · Punjab, India",
          maxZoom: 19,
        }).addTo(map);

        layerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        if (interactive) {
          map.on("click", (e: import("leaflet").LeafletMouseEvent) => {
            onSelectRef.current?.(
              Number(e.latlng.lat.toFixed(5)),
              Number(e.latlng.lng.toFixed(5))
            );
          });
        }
        setMapReady(true);
      }
    }

    initMap();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerRef.current = null;
      }
    };
  }, []);

  const syncMarkers = useCallback(async () => {
    if (!mapReady || !mapRef.current || !layerRef.current) return;
    const L = (await import("leaflet")).default;
    if (!layerRef.current || !mapRef.current) return;

    layerRef.current.clearLayers();

    if (selectedLocation) {
      L.circleMarker(selectedLocation, {
        radius: 18,
        fillColor: "#9fe870",
        color: "#163300",
        weight: 2,
        opacity: 0.65,
        fillOpacity: 0.35,
      }).addTo(layerRef.current);

      const pinIcon = L.divIcon({
        className: "civiceye-pin-icon",
        html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;">
          <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 0C7.163 0 0 7.163 0 16C0 27.25 16 40 16 40C16 40 32 27.25 32 16C32 7.163 24.837 0 16 0Z" fill="#163300"/>
            <circle cx="16" cy="15" r="7" fill="#9FE870"/>
            <circle cx="16" cy="15" r="3" fill="#163300"/>
          </svg>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const pinMarker = L.marker(selectedLocation, {
        icon: pinIcon,
        draggable: interactive,
      }).bindPopup(
        `<strong>Selected Location Pin</strong><br/>${selectedLocation[0].toFixed(
          5
        )}, ${selectedLocation[1].toFixed(5)}${
          interactive ? "<br/><em>Drag pin or click map to adjust</em>" : ""
        }`
      );

      if (interactive) {
        pinMarker.on("dragend", () => {
          const pos = pinMarker.getLatLng();
          onSelectRef.current?.(
            Number(pos.lat.toFixed(5)),
            Number(pos.lng.toFixed(5))
          );
        });
      }

      pinMarker.addTo(layerRef.current);

      mapRef.current.setView(
        selectedLocation,
        Math.max(mapRef.current.getZoom(), 13),
        { animate: true }
      );
    }

    districts.forEach((d) => {
      const marker = L.circleMarker([d.latitude, d.longitude], {
        radius: 9,
        fillColor: "#9fe870",
        color: "#163300",
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.9,
      });

      marker.bindPopup(
        `<div style="min-width:140px">
          <strong style="color:#163300">${d.name}</strong><br/>
          <span style="font-size:12px;color:#454745">${d.region} · Punjab</span>
        </div>`
      );

      if (onDistrictClick) {
        marker.on("click", () => onDistrictClick(d));
      }

      marker.addTo(layerRef.current!);
    });

    complaints.forEach((c) => {
      if (typeof c.latitude !== "number" || typeof c.longitude !== "number") return;
      const color = getCategoryColor((c.category as IssueCategory) || "Public Infrastructure");
      const marker = L.circleMarker([c.latitude, c.longitude], {
        radius: c.priority === "critical" ? 11 : 8,
        fillColor: color,
        color: "#ffffff",
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.92,
      });

      marker.bindPopup(
        `<div style="min-width:170px">
          <strong style="color:#163300">${c.complaint_number}</strong><br/>
          <span style="font-weight:600">${c.category}</span><br/>
          <span style="font-size:12px;color:#454745">${c.district_name || "Punjab"} · ${c.status}</span>
        </div>`
      );

      if (onMarkerClick) {
        marker.on("click", () => onMarkerClick(c));
      }

      marker.addTo(layerRef.current!);
    });
  }, [mapReady, complaints, districts, selectedLocation, interactive, onMarkerClick, onDistrictClick]);

  useEffect(() => {
    syncMarkers();
  }, [syncMarkers]);

  return (
    <div
      style={{
        position: "relative",
        height,
        width: "100%",
        borderRadius: "var(--radius-md)",
        overflow: "hidden",
        border: "1px solid var(--border-subtle)",
        backgroundColor: "var(--fog-light)",
      }}
    >
      <div ref={containerRef} style={{ height: "100%", width: "100%" }} />
    </div>
  );
}
