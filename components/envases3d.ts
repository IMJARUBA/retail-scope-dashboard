// Envases y etiquetas del anaquel en 3D. Medidas: 1 unidad = 1 metro.
import * as THREE from "three";
import type { Producto } from "@/lib/anaquel";

export const GRIS = "#c9ced6";

export function lienzo(ancho: number, alto: number, pintar: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = ancho;
  el.height = alto;
  pintar(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

const mezcla = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

function elipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, giro = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, giro, 0, Math.PI * 2);
  c.fill();
}

/** Chile curvo con su rabito. */
function chile(c: CanvasRenderingContext2D, x: number, y: number, largo: number, grosor: number, color: string, giro: number) {
  c.save();
  c.translate(x, y);
  c.rotate(giro);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-largo / 2, -grosor / 2);
  c.quadraticCurveTo(0, -grosor, largo / 2, grosor * 0.15);
  c.quadraticCurveTo(0, grosor * 0.75, -largo / 2, grosor / 2);
  c.quadraticCurveTo(-largo / 2 - grosor / 2, 0, -largo / 2, -grosor / 2);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.45)";
  c.lineWidth = grosor * 0.12;
  c.beginPath();
  c.moveTo(-largo / 2.6, -grosor * 0.2);
  c.quadraticCurveTo(0, -grosor * 0.5, largo / 3.5, -grosor * 0.05);
  c.stroke();
  c.strokeStyle = "#4d7c0f";
  c.lineWidth = grosor * 0.28;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-largo / 2 - grosor * 0.2, 0);
  c.quadraticCurveTo(-largo / 2 - grosor * 0.7, -grosor * 0.1, -largo / 2 - grosor * 0.75, -grosor * 0.6);
  c.stroke();
  c.restore();
}

function rodaja(c: CanvasRenderingContext2D, x: number, y: number, r: number, piel: string, pulpa: string, gajos = 8) {
  elipse(c, x, y, r, r, piel);
  elipse(c, x, y, r * 0.86, r * 0.86, "#fffbeb");
  elipse(c, x, y, r * 0.76, r * 0.76, pulpa);
  c.strokeStyle = "#fffbeb";
  c.lineWidth = r * 0.08;
  for (let i = 0; i < gajos; i++) {
    const a = (i / gajos) * Math.PI * 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
    c.stroke();
  }
}

/** Ilustración del contenido, centrada en (x, y) con radio r. */
function dibujo(c: CanvasRenderingContext2D, p: Producto, x: number, y: number, r: number) {
  const v = p.variedad;
  if (v.includes("rajas")) {
    for (const [dx, dy] of [[-0.55, 0.1], [0.05, -0.25], [0.55, 0.2]]) {
      elipse(c, x + dx * r, y + dy * r, r * 0.38, r * 0.36, "#3f6212");
      elipse(c, x + dx * r, y + dy * r, r * 0.27, r * 0.25, "#d9f99d");
      for (let i = 0; i < 6; i++) elipse(c, x + dx * r + Math.cos(i) * r * 0.12, y + dy * r + Math.sin(i * 1.7) * r * 0.11, r * 0.04, r * 0.05, "#fef9c3");
    }
  } else if (v.includes("Chipotle")) {
    chile(c, x - r * 0.1, y - r * 0.2, r * 1.5, r * 0.45, "#7f1d1d", 0.15);
    chile(c, x + r * 0.15, y + r * 0.3, r * 1.4, r * 0.42, "#9a3412", -0.2);
  } else if (v.includes("Serrano")) {
    for (const [dy, g] of [[-0.4, 0.1], [0, -0.08], [0.4, 0.14]]) chile(c, x, y + dy * r, r * 1.6, r * 0.24, "#4d7c0f", g);
  } else if (v.includes("enteros")) {
    chile(c, x - r * 0.15, y - r * 0.18, r * 1.5, r * 0.46, "#3f6212", -0.25);
    chile(c, x + r * 0.2, y + r * 0.28, r * 1.4, r * 0.44, "#65a30d", 0.18);
  } else if (v.includes("elote")) {
    chile(c, x - r * 0.5, y + r * 0.05, r * 0.9, r * 0.5, "#84cc16", -1);
    elipse(c, x + r * 0.1, y, r * 0.8, r * 0.36, "#facc15", -0.35);
    for (let i = -4; i <= 4; i++)
      for (let j = -1; j <= 1; j++) elipse(c, x + r * 0.1 + i * r * 0.15 + j * r * 0.05, y - i * r * 0.055 + j * r * 0.16, r * 0.065, r * 0.06, "#fde047");
  } else if (v.includes("Champi")) {
    for (const [dx, dy, k] of [[-0.45, 0.1, 0.8], [0.35, -0.05, 1]]) {
      c.fillStyle = "#e7d3b5";
      c.fillRect(x + dx * r - r * 0.12 * k, y + dy * r, r * 0.24 * k, r * 0.45 * k);
      elipse(c, x + dx * r, y + dy * r, r * 0.45 * k, r * 0.3 * k, "#a8845a");
      elipse(c, x + dx * r - r * 0.1, y + dy * r - r * 0.1, r * 0.14 * k, r * 0.07 * k, "#d6bb93");
    }
  } else if (v.startsWith("Salsa")) {
    const base = v.includes("verde") ? "#65a30d" : "#dc2626";
    elipse(c, x - r * 0.32, y + r * 0.08, r * 0.52, r * 0.48, base);
    elipse(c, x + r * 0.38, y - r * 0.02, r * 0.48, r * 0.44, v.includes("verde") ? "#84cc16" : "#ef4444");
    elipse(c, x - r * 0.45, y - r * 0.08, r * 0.14, r * 0.1, "#ffffff66");
    chile(c, x + r * 0.05, y + r * 0.45, r * 1.3, r * 0.26, v.includes("ranchera") ? "#b91c1c" : "#3f6212", -0.12);
    elipse(c, x - r * 0.32, y - r * 0.4, r * 0.2, r * 0.08, "#3f6212", 0.3);
  } else {
    // chícharo, zanahoria y verduras
    for (let i = 0; i < 16; i++) {
      const dx = Math.cos(i * 2.4) * r * (0.2 + (i % 5) * 0.14);
      const dy = Math.sin(i * 2.4) * r * (0.15 + (i % 4) * 0.12);
      if (i % 3 === 0) {
        c.fillStyle = "#f97316";
        c.fillRect(x + dx - r * 0.11, y + dy - r * 0.11, r * 0.22, r * 0.22);
      } else elipse(c, x + dx, y + dy, r * 0.13, r * 0.13, i % 3 === 1 ? "#65a30d" : "#facc15");
    }
  }
}

/** Fruta, hojas, gotas o burbujas de la etiqueta de una bebida. */
function sabor(c: CanvasRenderingContext2D, p: Producto, x: number, y: number, r: number) {
  const v = p.variedad;
  if (v === "Lima-limón") rodaja(c, x, y, r, "#4d7c0f", "#bef264");
  else if (v === "Naranja") rodaja(c, x, y, r, "#ea580c", "#fdba74");
  else if (v === "Toronja") rodaja(c, x, y, r, "#f59e0b", "#fb7185");
  else if (v === "Energética") {
    c.fillStyle = "#facc15";
    c.beginPath();
    [[0.2, -1], [-0.5, 0.1], [-0.02, 0.1], [-0.2, 1], [0.55, -0.15], [0.06, -0.15]].forEach(([dx, dy], i) => (i ? c.lineTo(x + dx * r, y + dy * r) : c.moveTo(x + dx * r, y + dy * r)));
    c.fill();
  } else if (v === "Té helado" || v === "Néctar") {
    elipse(c, x - r * 0.35, y, r * 0.65, r * 0.3, "#65a30d", -0.7);
    elipse(c, x + r * 0.3, y + r * 0.1, r * 0.65, r * 0.3, "#4d7c0f", 0.7);
    if (v === "Néctar") elipse(c, x, y + r * 0.35, r * 0.5, r * 0.55, p.marca.includes("Mango") ? "#f59e0b" : "#f9a8a8");
  } else if (v === "Agua natural") {
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.moveTo(x, y - r);
    c.bezierCurveTo(x + r, y, x + r * 0.6, y + r, x, y + r);
    c.bezierCurveTo(x - r * 0.6, y + r, x - r, y, x, y - r);
    c.fill();
  } else if (v === "Manzana") {
    elipse(c, x - r * 0.28, y + r * 0.08, r * 0.62, r * 0.78, "#dc2626", 0.2);
    elipse(c, x + r * 0.28, y + r * 0.08, r * 0.62, r * 0.78, "#dc2626", -0.2);
    elipse(c, x - r * 0.45, y - r * 0.18, r * 0.16, r * 0.26, "#fca5a5", 0.5);
    elipse(c, x + r * 0.3, y - r * 0.78, r * 0.34, r * 0.15, "#65a30d", -0.6);
  } else
    for (let i = 0; i < 11; i++) {
      const bx = x + Math.cos(i * 2.1) * r * (0.3 + (i % 4) * 0.2);
      const by = y + Math.sin(i * 2.7) * r * 0.9;
      const br = r * (0.06 + (i % 3) * 0.05);
      elipse(c, bx, by, br, br, "rgba(255,255,255,.35)");
      elipse(c, bx - br * 0.3, by - br * 0.3, br * 0.3, br * 0.3, "rgba(255,255,255,.85)");
    }
}

const W = 1024;
const H = 384;

/** Etiqueta del envase con la cara repetida dos veces alrededor. `apagado` la deja en gris. */
export function pintarEtiqueta(p: Producto, color: string, apagado: boolean, foto?: HTMLImageElement) {
  const refresco = p.bebida;
  const t = lienzo(W, H, (c) => {
    const fondo = c.createLinearGradient(0, 0, 0, H);
    fondo.addColorStop(0, mezcla(color, "#ffffff", 0.12));
    fondo.addColorStop(0.5, color);
    fondo.addColorStop(1, mezcla(color, "#000000", 0.28));
    c.fillStyle = fondo;
    c.fillRect(0, 0, W, H);
    c.textAlign = "center";

    for (const x of [0, W / 2]) {
      const m = x + W / 4;
      if (foto) {
        // Etiqueta proporcionada por el usuario, centrada y sin deformar
        const esc = Math.min((W / 2) / foto.width, H / foto.height);
        c.fillStyle = "#ffffff";
        c.fillRect(x, 0, W / 2, H);
        c.drawImage(foto, m - (foto.width * esc) / 2, (H - foto.height * esc) / 2, foto.width * esc, foto.height * esc);
        continue;
      }
      if (refresco) {
        c.fillStyle = "rgba(255,255,255,.92)";
        c.beginPath();
        c.moveTo(x, 262);
        c.bezierCurveTo(x + 150, 215, x + 330, 345, x + 512, 238);
        c.lineTo(x + 512, 268);
        c.bezierCurveTo(x + 330, 372, x + 150, 250, x, 292);
        c.fill();
        sabor(c, p, m + 118, 92, 58);
        const palabras = p.marca.split(" ");
        const dos = palabras.length > 1;
        c.font = `italic 900 ${dos ? 82 : 108}px "Trebuchet MS", Arial`;
        c.fillStyle = "#ffffff";
        c.shadowColor = "rgba(0,0,0,.45)";
        c.shadowOffsetY = 5;
        c.shadowBlur = 8;
        c.fillText(dos ? palabras.slice(0, -1).join(" ") : p.marca, m - 20, dos ? 136 : 180, 400);
        if (dos) c.fillText(palabras[palabras.length - 1], m + 18, 218, 400);
        c.shadowColor = "transparent";
        c.font = "600 30px Arial";
        c.fillText(p.variedad.toUpperCase(), m, 52, 300);
        c.font = "bold 36px Arial";
        c.fillText(p.tamano, m, 350);
      } else {
        // Nombre de la marca
        c.fillStyle = "#ffffff";
        c.font = '900 58px Georgia, "Times New Roman"';
        c.shadowColor = "rgba(0,0,0,.35)";
        c.shadowOffsetY = 3;
        c.fillText(p.marca, m, 74, 420);
        c.shadowColor = "transparent";
        c.fillStyle = "#fbbf24";
        c.fillRect(m - 130, 90, 260, 6);
        // Medallón con la ilustración
        elipse(c, m, 192, 168, 88, "#fbbf24");
        elipse(c, m, 192, 159, 80, "#fffbeb");
        dibujo(c, p, m, 192, 82);
        c.fillStyle = "#ffffff";
        c.font = "bold 40px Arial";
        c.fillText(p.variedad.toUpperCase(), m, 330, 440);
        c.font = "28px Arial";
        c.fillText(`Contenido neto ${p.tamano}`, m, 368);
      }
    }
    // Código de barras en la unión
    c.fillStyle = "#ffffff";
    c.fillRect(W / 2 - 24, 280, 48, 70);
    c.fillStyle = "#111827";
    for (let i = 0; i < 13; i++) c.fillRect(W / 2 - 20 + i * 3.1, 286, i % 3 ? 1.4 : 2.4, 54);

    if (apagado) {
      c.globalCompositeOperation = "saturation";
      c.fillStyle = "#808080";
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "rgba(203,208,216,.6)";
      c.fillRect(0, 0, W, H);
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.offset.x = 0.25; // deja una cara mirando al frente
  return t;
}

export type Pieza = { geo: THREE.BufferGeometry; mat: THREE.Material; dy: number; papel?: "etiqueta" | "metal" | "liquido" | "tapa" | "plastico" };

const vuelta = (puntos: [number, number][], r: number, h: number, caras = 36) =>
  new THREE.LatheGeometry(puntos.map(([x, y]) => new THREE.Vector2(x * r, y * h)), caras);

const metal = () => new THREE.MeshStandardMaterial({ color: "#dfe3e8", metalness: 0.95, roughness: 0.24 });
const papel = () => new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.08 });

/** Piezas que forman un envase. Todas se repiten juntas en cada posición. */
export function armar(p: Producto): Pieza[] {
  const r = p.ancho / 200;
  const h = p.alto / 100;

  if (p.envase === "lata") {
    const bebida = p.bebida;
    const base = vuelta([[0, -0.47], [0.8, -0.5], [0.9, -0.495], [1.015, -0.465], [0.99, -0.44]], r, h);
    const tapa = bebida
      ? vuelta([[1, 0.37], [0.96, 0.41], [0.84, 0.47], [0.86, 0.495], [0.82, 0.5], [0.78, 0.475], [0, 0.48]], r, h)
      : vuelta([[0.99, 0.44], [1.015, 0.47], [0.97, 0.5], [0.9, 0.47], [0.84, 0.485], [0.55, 0.475], [0, 0.48]], r, h);
    const alto = bebida ? 0.815 : 0.89;
    const anilla = new THREE.TorusGeometry(r * 0.2, r * 0.055, 8, 18);
    anilla.rotateX(-Math.PI / 2);
    anilla.scale(1, 1, 1.35);
    return [
      { geo: new THREE.CylinderGeometry(r, r, h * alto, 40, 1, true), mat: papel(), dy: h * (bebida ? -0.036 : 0), papel: "etiqueta" },
      { geo: base, mat: metal(), dy: 0, papel: "metal" },
      { geo: tapa, mat: metal(), dy: 0, papel: "metal" },
      { geo: anilla, mat: metal(), dy: h * 0.49, papel: "metal" },
    ];
  }

  const liquido = vuelta([[0, -0.488], [0.74, -0.485], [0.9, -0.45], [0.86, -0.4], [0.94, -0.34], [0.94, 0.1], [0.86, 0.18], [0.54, 0.29], [0.34, 0.35], [0, 0.355]], r, h, 28);
  const envase = vuelta(
    [[0, -0.5], [0.8, -0.497], [0.99, -0.46], [0.92, -0.405], [0.99, -0.35], [0.99, -0.27], [0.955, -0.255], [0.955, -0.02], [0.99, -0.005], [0.99, 0.1], [0.92, 0.18], [0.6, 0.29], [0.36, 0.37], [0.31, 0.43], [0.38, 0.44], [0.3, 0.452], [0.3, 0.47]],
    r, h, 28,
  );
  return [
    { geo: liquido, mat: new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0.05 }), dy: 0, papel: "liquido" },
    { geo: new THREE.CylinderGeometry(r * 0.975, r * 0.975, h * 0.23, 40, 1, true), mat: papel(), dy: h * -0.138, papel: "etiqueta" },
    { geo: new THREE.CylinderGeometry(r * 0.36, r * 0.36, h * 0.05, 22).toNonIndexed(), mat: new THREE.MeshStandardMaterial({ roughness: 0.35, flatShading: true }), dy: h * 0.49, papel: "tapa" },
    { geo: envase, mat: new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.2, roughness: 0.04, clearcoat: 1, depthWrite: false, envMapIntensity: 2.2 }), dy: 0, papel: "plastico" },
  ];
}

const SPRITES = new Map<string, string>();

/** Dibujo plano (de frente) de un envase, para la vista de planograma. */
export function dibujoPlano(p: Producto, color: string, apagado: boolean, foto?: HTMLImageElement): string {
  const clave = `${p.id}|${color}|${apagado}|${foto?.src.length ?? 0}`;
  const ya = SPRITES.get(clave);
  if (ya) return ya;

  const escala = 12; // píxeles por centímetro
  const w = Math.round(p.ancho * escala);
  const h = Math.round(p.alto * escala);
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const c = el.getContext("2d")!;
  const textura = pintarEtiqueta(p, color, apagado, foto);
  const etiqueta = textura.image as HTMLCanvasElement;
  textura.dispose();

  const liquido = apagado ? "#dde1e6" : color !== p.color ? color : (p.liquido ?? color);
  const tapa = apagado ? GRIS : color;
  // Sombra en las orillas y brillo, para que se vea redondo
  const volumen = (x: number, y: number, ancho: number, alto: number) => {
    const g = c.createLinearGradient(x, 0, x + ancho, 0);
    g.addColorStop(0, "rgba(0,0,0,.38)");
    g.addColorStop(0.2, "rgba(0,0,0,0)");
    g.addColorStop(0.3, "rgba(255,255,255,.4)");
    g.addColorStop(0.42, "rgba(255,255,255,0)");
    g.addColorStop(0.78, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,.42)");
    c.fillStyle = g;
    c.fillRect(x, y, ancho, alto);
  };
  const cara = (y: number, alto: number) => c.drawImage(etiqueta, 40, 0, W / 2 - 80, H, 0, y, w, alto);

  if (p.envase === "lata") {
    const borde = Math.max(3, h * 0.05);
    c.beginPath();
    c.roundRect(0, 0, w, h, w * 0.1);
    c.clip();
    c.fillStyle = "#cbd2da";
    c.fillRect(0, 0, w, h);
    cara(borde, h - 2 * borde);
    volumen(0, 0, w, h);
  } else {
    c.save();
    c.beginPath();
    c.moveTo(w * 0.36, h * 0.07);
    c.lineTo(w * 0.64, h * 0.07);
    c.lineTo(w * 0.64, h * 0.15);
    c.bezierCurveTo(w * 0.7, h * 0.24, w, h * 0.27, w, h * 0.38);
    c.lineTo(w, h * 0.95);
    c.quadraticCurveTo(w, h, w * 0.86, h);
    c.lineTo(w * 0.14, h);
    c.quadraticCurveTo(0, h, 0, h * 0.95);
    c.lineTo(0, h * 0.38);
    c.bezierCurveTo(0, h * 0.27, w * 0.3, h * 0.24, w * 0.36, h * 0.15);
    c.closePath();
    c.clip();
    c.fillStyle = liquido;
    c.fillRect(0, h * 0.14, w, h);
    c.fillStyle = "rgba(214,230,240,.55)";
    c.fillRect(0, 0, w, h * 0.14);
    cara(h * 0.47, h * 0.27);
    volumen(0, 0, w, h);
    c.restore();
    c.fillStyle = tapa;
    c.beginPath();
    c.roundRect(w * 0.33, 0, w * 0.34, h * 0.075, w * 0.04);
    c.fill();
    volumen(w * 0.33, 0, w * 0.34, h * 0.075);
  }
  const url = el.toDataURL("image/png");
  SPRITES.set(clave, url);
  return url;
}
