"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = { lat: number; lng: number };
type Props = { point: Point | null; radius: number; min: number; max: number; onPoint: (p: Point) => void; onRadius: (metres: number) => void };
type Parts = { map: L.Map; pin: L.Marker; circle: L.Circle; edge: L.Marker };

const INDIA: L.LatLngTuple = [22.6, 79.5];
const METRES_PER_DEGREE = 111_195, RAD = Math.PI / 180;
/** The point on the circle in the given direction (0 = north, 90 = east). */
const onEdge = (c: Point, metres: number, angle: number): L.LatLngTuple => [
  c.lat + (metres * Math.cos(angle * RAD)) / METRES_PER_DEGREE,
  c.lng + (metres * Math.sin(angle * RAD)) / (METRES_PER_DEGREE * Math.cos(c.lat * RAD)),
];
const angleTo = (c: Point, p: Point) => Math.atan2((p.lng - c.lng) * Math.cos(c.lat * RAD), p.lat - c.lat) / RAD;

const PIN = L.divIcon({ className: "", iconSize: [44, 44], iconAnchor: [22, 40], html: '<svg width="44" height="44" viewBox="0 0 24 24" fill="var(--color-hr-primary)" stroke="#fff" stroke-width="1.5" aria-hidden="true"><path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3" fill="#fff"/></svg>' });
const EDGE = L.divIcon({ className: "", iconSize: [44, 44], iconAnchor: [22, 22], html: '<span style="display:block;margin:12px;width:20px;height:20px;border-radius:50%;background:#fff;border:4px solid var(--color-hr-primary);box-shadow:0 1px 4px rgb(0 0 0/.4)"></span>' });

/** Move the pin for the point, and the round handle on the circle for the distance. */
export default function PlaceMap({ point, radius, min, max, onPoint, onRadius }: Props) {
  const box = useRef<HTMLDivElement>(null), parts = useRef<Parts | null>(null), angle = useRef(90), dragging = useRef(false);
  const now = useRef({ min, max, onPoint, onRadius });
  useEffect(() => { now.current = { min, max, onPoint, onRadius }; });

  useEffect(() => {
    if (!box.current) return;
    // The wheel scrolls the form, not the map
    const map = L.map(box.current, { scrollWheelZoom: false }).setView(INDIA, 4);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>' }).addTo(map);
    const circle = L.circle(INDIA, { radius: 100, color: "var(--color-hr-primary)", weight: 2, fillOpacity: 0.15, interactive: false });
    const pin = L.marker(INDIA, { icon: PIN, draggable: true, autoPan: true, keyboard: false, title: "Drag to move the point" });
    const edge = L.marker(INDIA, { icon: EDGE, draggable: true, keyboard: false, zIndexOffset: 1000, title: "Drag to change the distance" });
    const move = (at: L.LatLng) => { const p = at.wrap(); now.current.onPoint({ lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) }); };

    map.on("click", (e) => move(e.latlng));
    for (const m of [pin, edge]) m.on("dragstart", () => { dragging.current = true; });
    pin.on("drag", () => { const c = pin.getLatLng(); circle.setLatLng(c); edge.setLatLng(onEdge(c, circle.getRadius(), angle.current)); });
    pin.on("dragend", () => { dragging.current = false; move(pin.getLatLng()); });
    edge.on("drag", () => {
      const c = pin.getLatLng(), to = edge.getLatLng(), { min, max, onRadius } = now.current;
      const metres = Math.min(max, Math.max(min, Math.round(map.distance(c, to) / 5) * 5));
      angle.current = angleTo(c, to);
      circle.setRadius(metres);
      onRadius(metres);
    });
    edge.on("dragend", () => { dragging.current = false; edge.setLatLng(onEdge(pin.getLatLng(), circle.getRadius(), angle.current)); });

    const sized = new ResizeObserver(() => map.invalidateSize());
    sized.observe(box.current);
    parts.current = { map, pin, circle, edge };
    return () => { sized.disconnect(); map.remove(); parts.current = null; };
  }, []);

  const lat = point?.lat, lng = point?.lng;
  useEffect(() => {
    const p = parts.current;
    if (!p || dragging.current) return;
    if (lat === undefined || lng === undefined) { p.circle.remove(); p.pin.remove(); p.edge.remove(); return; }
    const isNew = !p.map.hasLayer(p.pin);
    p.pin.setLatLng([lat, lng]).addTo(p.map);
    p.circle.setLatLng([lat, lng]).setRadius(radius).addTo(p.map);
    p.edge.setLatLng(onEdge({ lat, lng }, radius, angle.current)).addTo(p.map);
    // Only move the view when the circle does not fit in it, or is too small to work with
    const around = L.latLng(lat, lng).toBounds(radius * 2);
    const wide = p.map.latLngToContainerPoint(around.getNorthEast()).x - p.map.latLngToContainerPoint(around.getSouthWest()).x;
    if (isNew || wide < 60 || !p.map.getBounds().contains(around)) p.map.fitBounds(around, { padding: [28, 28], maxZoom: 18, animate: false });
  }, [lat, lng, radius]);

  // isolate: keeps the high z-index values of the map inside this box
  return <div ref={box} role="group" aria-label="Map of the place" className="isolate h-[300px] w-full overflow-hidden rounded-lg border border-hr-line" />;
}
