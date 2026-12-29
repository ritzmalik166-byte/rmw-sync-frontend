import { select } from "d3-selection";
import "d3-transition";
import { zoom, zoomIdentity, type D3ZoomEvent } from "d3-zoom";
import type { MapNode, TeamTree } from "@/lib/teamMap";

/** Draws the team tree: a WebGL dot grid, the tree on an HTML5 canvas above it, and d3-zoom for pan, wheel and pinch. */

const TONES = [
  { line: "#93b4f5", soft: "#eff4ff", ink: "#1d4ed8" },
  { line: "#8fb3cf", soft: "#eaf1f7", ink: "#1b4470" },
  { line: "#86c7ae", soft: "#e9f7f1", ink: "#047857" },
  { line: "#e2b878", soft: "#fdf5e6", ink: "#92400e" },
  { line: "#e3a3a3", soft: "#fdf0f0", ink: "#b91c1c" },
  { line: "#c5cbd6", soft: "#f1f3f7", ink: "#374151" },
];
const AVATARS = [["#1d4ed8", "#1d4ed8"], ["#92400e", "#92400e"], ["#047857", "#047857"], ["#1b4470", "#1b4470"], ["#6d28d9", "#6d28d9"]];
const PLACEHOLDER_IMAGE = /dicebear\.com|pravatar\.cc|ui-avatars\.com/i;
const INK = "#111827", MUTED = "#5b6472";

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAGMENT = `precision highp float;
uniform vec2 size;uniform vec3 view;uniform float dpr;
float dots(vec2 w,float step,float r){vec2 g=abs(fract(w/step+.5)-.5)*step*view.z;return 1.-smoothstep(r-.6,r+.6,length(g));}
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/dpr;
  vec3 c=vec3(.957,.965,.98);
  vec2 w=(px-view.xy)/view.z;float l=log2(1./view.z);float f=fract(l),s=28.*exp2(floor(l));
  float a=max(dots(w,s*2.,1.25),dots(w,s,1.25)*(1.-f));
  c=mix(c,vec3(.67,.72,.79),a*.6);
  gl_FragColor=vec4(c,1.);
}`;

/** Returns a paint function, or null when the device has no WebGL (the CSS dots behind the canvas show instead). */
function createBackdrop(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const size = u("size"), view = u("view"), ratio = u("dpr");
  return (x: number, y: number, k: number, dpr: number) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform3f(view, x, y, k);
    gl.uniform1f(ratio, dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

export type TeamMapHandle = {
  fit: () => void; zoomBy: (factor: number) => void; panBy: (dx: number, dy: number) => void;
  /** Glide to a person and ring their card. */
  focus: (userId: number, mark?: boolean) => void;
  destroy: () => void;
};

export function createTeamMap({ box, backdrop, canvas, pulse, minimap, tree, meId, onPick, onZoom }: {
  box: HTMLElement; backdrop: HTMLCanvasElement; canvas: HTMLCanvasElement; pulse: HTMLElement; minimap: HTMLCanvasElement;
  tree: TeamTree; meId: number | null; onPick: (node: MapNode) => void; onZoom: (percent: number) => void;
}): TeamMapHandle {
  const ctx = canvas.getContext("2d")!;
  const mini = minimap.getContext("2d")!;
  const paintBackdrop = createBackdrop(backdrop);
  const font = getComputedStyle(box).fontFamily;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const me = meId != null ? tree.byUser.get(meId) : undefined;
  const mine = new Set<MapNode>();
  for (let n = me; n; n = n.parent) mine.add(n);
  let view = zoomIdentity, W = 0, H = 0, dpr = 1, frame = 0, percent = 0;
  let hover: MapNode | null = null, marked: MapNode | null = null, touched = false, alive = true;

  // ---- branches: one thick root per column, thin twigs into each card ----
  const roots: { tone: number; width: number; path: Path2D }[] = [];
  const route = (n: MapNode) => {
    const parent = n.parent!, path = new Path2D(), px = parent.x + parent.w / 2, py = parent.y + parent.h;
    path.moveTo(px, py);
    if (n.kind === "person") {
      const spine = n.x - 20, top = parent.leaves[0].y, mid = n.y + n.h / 2;
      path.bezierCurveTo(px, py + 52, spine, top - 58, spine, top - 4);
      path.lineTo(spine, mid - 16);
      path.quadraticCurveTo(spine, mid, n.x + 2, mid);
    } else {
      const x = n.x + n.w / 2;
      path.bezierCurveTo(px, py + 50, x, n.y - 50, x, n.y);
    }
    return path;
  };
  for (const n of tree.nodes) {
    if (!n.parent) continue;
    const size = n.leaves.length + n.kids.length;
    roots.push({ tone: n.tone, width: n.kind === "person" ? 2.5 : 4 + Math.min(6, Math.log2(size + 1)), path: route(n) });
    if (n.kind === "person" && n.parent.leaves.indexOf(n) < n.parent.cols) {
      // the shared part of a column is drawn again, thicker, so it narrows towards the cards like a root
      const { parent } = n, p = new Path2D(), px = parent.x + parent.w / 2, py = parent.y + parent.h, top = parent.leaves[0].y;
      p.moveTo(px, py);
      p.bezierCurveTo(px, py + 52, n.x - 20, top - 58, n.x - 20, top - 4);
      roots.push({ tone: n.tone, width: 5, path: p });
    }
  }
  const myRoute = tree.nodes.filter((n) => n.parent && mine.has(n)).map(route);

  // ---- photos and text ----
  const photos = new Map<string, HTMLImageElement | null>();
  const photo = (url: string | null | undefined) => {
    if (!url || PLACEHOLDER_IMAGE.test(url)) return null;
    if (!photos.has(url)) {
      photos.set(url, null);
      const img = new Image();
      img.onload = () => { photos.set(url, img); redraw(); };
      img.src = url;
    }
    return photos.get(url) ?? null;
  };
  const cut = new Map<string, string>();
  const text = (value: string, x: number, y: number, max: number, style: string, color: string) => {
    ctx.font = `${style} ${font}`;
    ctx.fillStyle = color;
    const key = `${style}|${max}|${value}`;
    let shown = cut.get(key);
    if (shown == null) {
      shown = value;
      while (shown.length > 1 && ctx.measureText(shown === value ? shown : `${shown}…`).width > max) shown = shown.slice(0, -1);
      if (shown !== value) shown = `${shown.trimEnd()}…`;
      cut.set(key, shown);
    }
    ctx.fillText(shown, x, y);
  };
  const rounded = (x: number, y: number, w: number, h: number, r: number) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  function drawAvatar(n: MapNode, cx: number, cy: number, r: number) {
    const p = n.person!, img = photo(p.user_image);
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(cx, cy, r + 2.5, 0, 7); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
    if (img) {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, cx - r, cy - r, r * 2, r * 2);
    } else {
      // same colour rule as UserAvatar, so a person looks the same everywhere
      const name = p.user_name.trim(), hash = [...name].reduce((s, ch) => s + (ch.codePointAt(0) ?? 0), 0);
      const [from, to] = AVATARS[hash % AVATARS.length], fill = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      fill.addColorStop(0, from); fill.addColorStop(1, to);
      ctx.fillStyle = fill; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = "rgba(255,255,255,.2)"; ctx.beginPath(); ctx.arc(cx - r * 0.5, cy - r * 0.6, r * 0.85, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = `800 ${r * 0.95}px ${font}`;
      ctx.fillText(name[0]?.toUpperCase() ?? "?", cx, cy + r * 0.34);
      ctx.textAlign = "left";
    }
    ctx.restore();
  }

  function drawNode(n: MapNode, detail: boolean) {
    const { x, y, w, h } = n, tone = TONES[n.tone], isMe = n === me, r = n.kind === "group" ? h / 2 : 18;
    ctx.fillStyle = "rgba(16,24,40,.06)";
    rounded(x + 1, y + 5, w, h, r); ctx.fill();
    if (isMe || n.kind === "root") {
      const fill = ctx.createLinearGradient(x, y, x + w, y + h);
      fill.addColorStop(0, isMe ? "#1d4ed8" : "#0b1f36"); fill.addColorStop(1, isMe ? "#1d4ed8" : "#0b1f36");
      ctx.fillStyle = fill;
    } else ctx.fillStyle = n.kind === "group" ? tone.soft : "#ffffff";
    rounded(x, y, w, h, r); ctx.fill();
    ctx.lineWidth = n === hover || n === marked ? 3 : 1.5;
    ctx.strokeStyle = n === marked ? "#d97706" : n === hover ? "#1d4ed8" : isMe ? "#fff" : n.kind === "root" ? "#0b1f36" : tone.line;
    ctx.stroke();

    const dark = isMe || n.kind === "root";
    if (n.kind === "group") {
      ctx.textAlign = "center";
      if (detail) {
        text(n.label, x + w / 2, y + 20, w - 36, "700 14.5px", tone.ink);
        text(n.note, x + w / 2, y + 36, w - 36, "500 11.5px", tone.ink);
      } else text(n.label, x + w / 2, y + 30, w - 20, "700 21px", tone.ink);
      ctx.textAlign = "left";
      return;
    }
    const ar = n.kind === "root" ? 27 : n.kind === "lead" ? 23 : 21, cx = x + ar + 13, tx = cx + ar + 12, room = x + w - tx - 10;
    drawAvatar(n, cx, y + h / 2, ar);
    if (!detail) {
      // too small to read: first name only, larger
      text(n.label.split(/\s+/)[0], tx, y + h / 2 + 8, room, "700 22px", dark ? "#fff" : INK);
      return;
    }
    const tag = isMe ? "You" : n.kind === "root" ? "Owner" : n.kind === "lead" ? "Team lead" : "";
    if (n.kind === "root" || !tag) {
      text(n.label, tx, y + h / 2 - 3, room, n.kind === "root" ? "700 16px" : "600 14px", dark ? "#fff" : INK);
      text(isMe && n.kind === "root" ? "You · Owner" : n.note, tx, y + h / 2 + 15, room, "500 12px", dark ? "#b9c6d8" : MUTED);
      return;
    }
    text(n.label, tx, y + h / 2 - 5, room, "700 14px", dark ? "#fff" : INK);
    ctx.font = `700 11px ${font}`;
    const tw = ctx.measureText(tag).width + 14;
    ctx.fillStyle = isMe ? "#e4ae44" : "#fdf5e6";
    rounded(tx, y + h / 2 + 3, tw, 18, 6); ctx.fill();
    ctx.fillStyle = isMe ? "#0b1f36" : "#92400e"; ctx.fillText(tag, tx + 7, y + h / 2 + 16);
    text(n.note, tx + tw + 7, y + h / 2 + 16, room - tw - 7, "500 12px", dark ? "#b9c6d8" : MUTED);
  }

  function drawMinimap() {
    const mw = minimap.clientWidth, mh = minimap.clientHeight;
    if (!mw) return;
    const s = Math.min((mw - 16) / tree.width, (mh - 16) / tree.height), ox = (mw - tree.width * s) / 2, oy = (mh - tree.height * s) / 2;
    mini.setTransform(dpr, 0, 0, dpr, 0, 0);
    mini.clearRect(0, 0, mw, mh);
    for (const n of tree.nodes) {
      mini.fillStyle = n === me ? "#1d4ed8" : n === marked ? "#d97706" : n.kind === "root" ? "#0b1f36" : TONES[n.tone].line;
      const grow = n === me || n === marked ? 1.5 : 0;
      mini.fillRect(ox + n.x * s - grow, oy + n.y * s - grow, Math.max(2, n.w * s) + grow * 2, Math.max(1.5, n.h * s) + grow * 2);
    }
    const x = Math.max(1, ox + view.invertX(0) * s), y = Math.max(1, oy + view.invertY(0) * s);
    const x2 = Math.min(mw - 1, ox + view.invertX(W) * s), y2 = Math.min(mh - 1, oy + view.invertY(H) * s);
    if (x2 > x && y2 > y) {
      mini.fillStyle = "rgba(29,78,216,.1)"; mini.strokeStyle = "#1d4ed8"; mini.lineWidth = 1.5;
      mini.fillRect(x, y, x2 - x, y2 - y); mini.strokeRect(x, y, x2 - x, y2 - y);
    }
  }

  function draw() {
    cancelAnimationFrame(frame); // resize draws at once, so a queued frame is no longer needed
    frame = 0;
    if (!alive || !W || !H) return;
    paintBackdrop?.(view.x, view.y, view.k, dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.translate(view.x, view.y);
    ctx.scale(view.k, view.k);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const r of roots) { ctx.strokeStyle = TONES[r.tone].line; ctx.lineWidth = r.width; ctx.stroke(r.path); }
    ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 5;
    for (const p of myRoute) ctx.stroke(p);
    const left = view.invertX(0), right = view.invertX(W), top = view.invertY(0), bottom = view.invertY(H);
    for (const n of tree.nodes) if (n.x < right && n.x + n.w > left && n.y < bottom && n.y + n.h > top) drawNode(n, view.k >= 0.55);
    if (me) {
      pulse.style.transform = `translate(${view.applyX(me.x)}px,${view.applyY(me.y)}px)`;
      pulse.style.width = `${me.w * view.k}px`;
      pulse.style.height = `${me.h * view.k}px`;
      pulse.style.borderRadius = `${18 * view.k}px`;
    }
    drawMinimap();
    const next = Math.round(view.k * 100);
    if (next !== percent) onZoom((percent = next));
  }
  const redraw = () => { if (alive && !frame) frame = requestAnimationFrame(draw); };

  // ---- pan and zoom ----
  const behaviour = zoom<HTMLCanvasElement, unknown>().scaleExtent([0.08, 2.5]).clickDistance(5).tapDistance(12)
    .on("zoom", (e: D3ZoomEvent<HTMLCanvasElement, unknown>) => { view = e.transform; if (e.sourceEvent) touched = true; redraw(); });
  const surface = select(canvas).call(behaviour);
  const go = (t: typeof zoomIdentity, ms = 750) => {
    if (calm || !ms) behaviour.transform(surface, t);
    else behaviour.transform(surface.transition().duration(ms), t);
  };
  const fitView = () => {
    const k = Math.min(1.1, Math.max(0.08, Math.min((W - 40) / tree.width, (H - 110) / tree.height)));
    return zoomIdentity.translate((W - tree.width * k) / 2, Math.max(56, (H - tree.height * k) / 2)).scale(k);
  };
  const at = (n: MapNode, k: number) => zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(n.x + n.w / 2), -(n.y + n.h / 2));

  const hit = (e: MouseEvent, target: HTMLElement) => {
    const b = target.getBoundingClientRect(), [x, y] = view.invert([e.clientX - b.left, e.clientY - b.top]);
    return tree.nodes.find((n) => n.person && x >= n.x && x <= n.x + n.w && y >= n.y && y <= n.y + n.h) ?? null;
  };
  const onClick = (e: MouseEvent) => { const n = hit(e, canvas); if (n) onPick(n); };
  const onMove = (e: PointerEvent) => {
    const n = e.pointerType === "mouse" ? hit(e, canvas) : null;
    if (n === hover) return;
    hover = n;
    canvas.style.cursor = n ? "pointer" : "";
    redraw();
  };
  const onLeave = () => { hover = null; redraw(); };
  const onMini = (e: PointerEvent) => {
    if (e.type === "pointermove" && !e.buttons) return;
    const b = minimap.getBoundingClientRect(), s = Math.min((b.width - 16) / tree.width, (b.height - 16) / tree.height);
    const x = (e.clientX - b.left - (b.width - tree.width * s) / 2) / s, y = (e.clientY - b.top - (b.height - tree.height * s) / 2) / s;
    touched = true;
    go(zoomIdentity.translate(W / 2, H / 2).scale(view.k).translate(-x, -y), 0);
  };
  canvas.addEventListener("click", onClick);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  minimap.addEventListener("pointerdown", onMini);
  minimap.addEventListener("pointermove", onMini);

  const resize = () => {
    const first = !W, w = box.clientWidth, h = box.clientHeight;
    // the observer also reports the starting size, which must not cut the opening glide short
    if (!w || !h || (w === W && h === H)) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const [c, cw, ch] of [[canvas, w, h], [backdrop, w, h], [minimap, minimap.clientWidth, minimap.clientHeight]] as const) {
      c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
    }
    const centre = view.invert([W / 2, H / 2]);
    W = w; H = h;
    behaviour.extent([[0, 0], [w, h]]).translateExtent([[-w, -h], [tree.width + w, tree.height + h]]);
    // show the whole tree once, then glide to the signed-in person
    if (first) { go(fitView(), 0); if (me) go(at(me, Math.min(1, Math.max(0.8, w / 900))), 1300); }
    else go(touched || me ? zoomIdentity.translate(w / 2, h / 2).scale(view.k).translate(-centre[0], -centre[1]) : fitView(), 0);
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(box);
  resize();
  document.fonts?.ready.then(() => { cut.clear(); redraw(); });

  return {
    fit: () => { touched = true; go(fitView()); },
    zoomBy: (factor) => { touched = true; if (calm) behaviour.scaleBy(surface, factor); else behaviour.scaleBy(surface.transition().duration(220), factor); },
    panBy: (dx, dy) => { touched = true; behaviour.translateBy(surface, dx / view.k, dy / view.k); },
    focus: (userId, mark = false) => {
      const n = tree.byUser.get(userId);
      if (!n) return;
      touched = true;
      marked = mark && n !== me ? n : null;
      go(at(n, Math.max(0.95, Math.min(1.2, view.k))), 900);
      redraw();
    },
    destroy: () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      surface.interrupt().on(".zoom", null);
      canvas.removeEventListener("click", onClick);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      minimap.removeEventListener("pointerdown", onMini);
      minimap.removeEventListener("pointermove", onMini);
    },
  };
}
