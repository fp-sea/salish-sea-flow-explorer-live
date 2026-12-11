// My location: the device's position (browser geolocation, GPS on a phone) as a blue dot on the
// map with a ring for its accuracy, followed while the page is open.
//
// The position never leaves the browser: it isn't stored, put in links or sent anywhere. Browsers
// only offer it on https pages (GitHub Pages is) or localhost, and ask the person first.
//
// MyLocation({ stage, proj, onFix(fix, first), onError(msg) }):
//   start() / stop(), .on, .fix = { lat, lon, x, y, acc (m), t }.
// whereIs(lat, lon, bbox) → "inside" | "outside" (the model's box, region.json bbox).
// errorText(code) → what to tell the person for a GeolocationPositionError code (1 denied,
//   2 unavailable, 3 timeout) or 0 (no geolocation here: an http page or an old browser).

import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

export const whereIs = (lat, lon, b) => (lat >= b.latMin && lat <= b.latMax && lon >= b.lonMin && lon <= b.lonMax ? "inside" : "outside");

export function errorText(code) {
  if (code === 1) return "Location is blocked for this page. Allow it in the browser's site settings (iPhone: Settings → Privacy & Security → Location Services → Safari Websites → While Using).";
  if (code === 2) return "This device couldn't find its position (no GPS fix or network location). Try again outside or in a moment.";
  if (code === 3) return "Finding your position took too long. Try again.";
  return "This browser can't share a location with this page (it needs https and a browser with location support).";
}

export class MyLocation {
  constructor({ stage, proj, onFix, onError }) {
    Object.assign(this, { stage, proj, onFix, onError });
    this.on = false; this.fix = null; this.watch = null;
    const d = document.createElement("div"); d.className = "me-dot"; d.title = "You are here (this device's position)";
    this.dot = new CSS2DObject(d); this.dot.visible = false; stage.scene.add(this.dot);
    this.ring = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0x2f7df6, transparent: true, opacity: 0.18, depthTest: false }));
    this.ring.renderOrder = 31; this.ring.visible = false; stage.scene.add(this.ring);
  }

  start() {
    if (this.on) return;
    if (!navigator.geolocation || !window.isSecureContext) { this.onError?.(errorText(0)); return; }
    this.on = true; this.first = true;
    this.watch = navigator.geolocation.watchPosition((p) => this.place(p), (e) => { if (!this.fix || e.code === 1) this.stop(); this.onError?.(errorText(e.code)); },
      { enableHighAccuracy: true, maximumAge: 10e3, timeout: 30e3 });
  }

  stop() {
    if (this.watch != null) navigator.geolocation.clearWatch(this.watch);
    this.watch = null; this.on = false; this.fix = null;
    this.dot.visible = this.ring.visible = false; this.stage.markDirty();
  }

  place(p) {
    const { latitude: lat, longitude: lon, accuracy: acc } = p.coords, { x, y } = this.proj.toXY(lat, lon);
    this.fix = { lat, lon, x, y, acc, t: p.timestamp };
    this.dot.position.set(x, y, 0.03); this.dot.visible = true;
    const r = Math.max(0.02, acc / 1000); this.ring.scale.set(r, r, 1); this.ring.position.set(x, y, 0.025); this.ring.visible = acc > 30;
    this.stage.markDirty();
    const first = this.first; this.first = false;
    this.onFix?.(this.fix, first);
  }
}
