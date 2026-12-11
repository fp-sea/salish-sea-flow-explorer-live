// Picking a moving 3D particle, and keeping a followed parcel in view.
//
// nearestHead(heads, toScreen, px, py, maxPx): the particle whose head is drawn nearest the pointer.
//   heads: [{i, x, y, z, s, D}] in scene units (layers/particles3d.js heads()); toScreen(x, y, z) →
//   [sx, sy] in page pixels, or null when behind the camera. → the head within maxPx, or null.
// followStep(target, dot, dt, rate): how far to pan the camera this frame so the dot it follows
//   drifts back toward the centre of the view — a smooth chase, not a jump: a share 1 − e^(−rate·dt)
//   of the gap each frame (rate 3/s closes ~95 % in a second). → [dx, dy, dz], scene units.
//
// The page (app.js) clicks a head to start a real-time path from that particle's spot and depth
// (layers/paths3d.js trace), and pans the orbit target and camera together by followStep while
// "Keep it in view" is on, so the angle and distance stay as the user set them.

export function nearestHead(heads, toScreen, px, py, maxPx = 12) {
  let best = null, bd = maxPx * maxPx;
  for (const h of heads) {
    const p = toScreen(h.x, h.y, h.z); if (!p) continue;
    const d = (p[0] - px) ** 2 + (p[1] - py) ** 2;
    if (d <= bd) { bd = d; best = h; }
  }
  return best;
}

export function followStep(target, dot, dt, rate = 3) {
  const k = 1 - Math.exp(-rate * Math.max(0, Math.min(0.25, dt)));
  return [(dot[0] - target[0]) * k, (dot[1] - target[1]) * k, (dot[2] - target[2]) * k];
}
