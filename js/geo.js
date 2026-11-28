/* Copyright (c) 2026 moissmart1. All rights reserved. No licence is granted: do not copy, adapt or reuse this code or design, and do not use it to train or prompt an AI system to reproduce it. See LICENSE. */
// Distances on the ground. Pure: no DOM, no storage, no clock of its own.
// A position here is { lat, lng, at, accuracy } (degrees, ms, metres); it
// only ever lives in this phone's memory (js/where.js).

// The longest a position is trusted, and the roughest.
export const FRESH_MS = 3 * 60 * 1000;
export const ROUGH_M = 300;

const R = 6371008.8; // the Earth's mean radius, metres
const rad = (d) => (d * Math.PI) / 180;
const num = (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

// { lat, lng } from numbers or numbers as text, else null.
export function point(v) {
  if (!v || typeof v !== "object") return null;
  const lat = num(v.lat);
  const lng = num(v.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

// Metres between two points along the ground (haversine).
export function metres(a, b) {
  const p = point(a);
  const q = point(b);
  if (!p || !q) return NaN;
  const dLat = rad(q.lat - p.lat);
  const dLng = rad(q.lng - p.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(p.lat)) * Math.cos(rad(q.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

// On foot the way is longer than the straight line: streets bend, blocks
// are walked round. Every distance shown (and every limit below that is "on
// foot") is the straight line times this.
export const WALK_FACTOR = 1.3;
export const WALK_M_PER_MIN = 70; // an easy pace, hills and altitude allowed for

// How far north and east b is of a, in metres (negative: south, west). null when either is not a point.
export function parts(a, b) {
  const p = point(a);
  const q = point(b);
  if (!p || !q) return null;
  return { north: rad(q.lat - p.lat) * R, east: rad(q.lng - p.lng) * R * Math.cos(rad((p.lat + q.lat) / 2)) };
}

// Metres on foot between two points: the straight line times WALK_FACTOR. NaN when either is not a point.
export function walkMetres(a, b) {
  return metres(a, b) * WALK_FACTOR;
}

// Minutes on foot for metres on foot, rounded up, never under 1.
export function walkMinutes(m) {
  return Math.max(1, Math.ceil(m / WALK_M_PER_MIN));
}

// "N", "S", "E" or "W": the longer of the two parts decides; equal parts say N or S. "" when both are under half a metre.
export function compass(a, b) {
  const g = parts(a, b);
  if (!g || (Math.abs(g.north) < 0.5 && Math.abs(g.east) < 0.5)) return "";
  return Math.abs(g.north) >= Math.abs(g.east) ? (g.north >= 0 ? "N" : "S") : g.east >= 0 ? "E" : "W";
}

// A distance as the sign and the words beside it print it: metres under
// 1 km, to the nearest 10 ("450 m", never under "10 m"), then kilometres,
// one decimal to 10 km ("1.2 km"), whole after ("24 km").
// -> { num: "450", unit: "m", text: "450 m" }, or null for NaN or a negative.
export function distanceParts(m) {
  if (!Number.isFinite(m) || m < 0) return null;
  if (m < 995) {
    const num = String(Math.max(10, Math.round(m / 10) * 10));
    return { num, unit: "m", text: num + " m" };
  }
  const num = m < 9950 ? (m / 1000).toFixed(1) : String(Math.round(m / 1000));
  return { num, unit: "km", text: num + " km" };
}

// "450 m", "1.2 km", "24 km"; "" for NaN or a negative.
export function distanceText(m) {
  const d = distanceParts(m);
  return d ? d.text : "";
}

// A position is used only when it is at most 3 minutes old and 300 m or better.
export function usable(pos, now) {
  if (!pos || !point(pos)) return false;
  const at = num(pos.at);
  const acc = num(pos.accuracy);
  if (!Number.isFinite(at) || !Number.isFinite(acc) || acc < 0 || acc > ROUGH_M) return false;
  // A phone's clock a little ahead is allowed; a minute ahead is not believed.
  return now - at <= FRESH_MS && at - now <= 60 * 1000;
}

// What a pasted directions link would give away: its start is often where
// someone was. Refused, never read.
export const DIRECTIONS_LINK = "That’s a directions link. Paste the place’s own link.";
const isDirections = (s) => /\/dir\//i.test(s);

// Why a pasted link cannot be used, or "".
export function linkProblem(text) {
  return typeof text === "string" && isDirections(text.trim()) ? DIRECTIONS_LINK : "";
}

// The position in a pasted Google Maps link: the place's own pin
// (!3d<lat>!4d<lng>) when the link has one, else, only in a place or search
// link, the map's centre (@<lat>,<lng>). null for a directions link (its
// start may be where someone was), a bare map view (its centre may be too)
// and a link with neither (a short maps.app.goo.gl link). Backend/Pure.js
// pointFromLink is the same rule.
export function pointFromLink(text) {
  if (typeof text !== "string") return null;
  const s = text.trim();
  if (isDirections(s)) return null;
  const pin = /!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/.exec(s);
  const at = /\/(?:place|search)\//i.test(s) ? /@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/.exec(s) : null;
  const m = pin || at;
  return m ? point({ lat: m[1], lng: m[2] }) : null;
}
