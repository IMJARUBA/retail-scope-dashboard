"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Acomodo, Producto } from "@/lib/anaquel";

// Anaquel en 3D. Medidas: 1 unidad = 1 metro.

export type Vista = "frente" | "angulo";

const GRIS = "#c9ced6";
const LIQUIDO: Record<string, string> = { cola: "#2b120b", lima: "#cfe9b9", naranja: "#f57c0c", toronja: "#f3a3b4", manzana: "#c8871c" };

type Parte = { malla: THREE.InstancedMesh; dy: number };
type Surtido = { p: Producto; partes: Parte[]; destinos: THREE.Vector3[]; adelante: boolean };

type Escena = {
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  contenido: THREE.Group;
  surtido: Surtido[];
  texturas: Map<string, THREE.CanvasTexture>;
  inicio: number;
  ancho: number;
  alto: number;
  sucio: boolean; // solo se vuelve a dibujar cuando algo cambió
};

function lienzo(ancho: number, alto: number, pintar: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = ancho;
  el.height = alto;
  pintar(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Etiqueta del envase, con la cara repetida dos veces alrededor. `apagado` la deja en gris. */
function etiqueta(e: Escena, p: Producto, color: string, apagado: boolean) {
  const clave = `${p.id}|${color}|${apagado}`;
  const hecha = e.texturas.get(clave);
  if (hecha) return hecha;
  const refresco = p.envase === "botella" || p.tamano === "355 ml";
  const base = apagado ? GRIS : color;
  const t = lienzo(768, 192, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 768, 192);
    c.textAlign = "center";
    for (const x of [0, 384]) {
      if (refresco) {
        c.strokeStyle = apagado ? "#dfe3e8" : "rgba(255,255,255,.55)";
        c.lineWidth = 12;
        c.beginPath();
        c.moveTo(x, 150);
        c.bezierCurveTo(x + 110, 105, x + 250, 190, x + 384, 130);
        c.stroke();
        c.fillStyle = apagado ? "#f1f3f5" : "#ffffff";
        const palabras = p.marca.split(" ");
        const dos = palabras.length > 1;
        c.font = `italic bold ${dos ? 52 : 66}px Arial`;
        c.fillText(dos ? palabras.slice(0, -1).join(" ") : p.marca, x + 192, dos ? 68 : 92, 250);
        if (dos) c.fillText(palabras[palabras.length - 1], x + 192, 120, 250);
        c.font = "bold 24px Arial";
        c.fillText(p.tamano, x + 192, 172);
      } else {
        c.fillStyle = apagado ? "#eceef1" : "#fffdf7";
        c.beginPath();
        c.roundRect(x + 72, 16, 240, 160, 20);
        c.fill();
        c.fillStyle = base;
        c.font = "bold 31px Arial";
        c.fillText(p.marca.toUpperCase(), x + 192, 56, 222);
        c.fillStyle = apagado ? "#9aa1ac" : "#1f2937";
        c.font = "bold 26px Arial";
        const palabras = p.variedad.split(" ");
        const mitad = Math.ceil(palabras.length / 2);
        c.fillText(palabras.slice(0, mitad).join(" "), x + 192, 97, 222);
        c.fillText(palabras.slice(mitad).join(" "), x + 192, 126, 222);
        c.fillStyle = base;
        c.fillRect(x + 132, 140, 120, 28);
        c.fillStyle = "#ffffff";
        c.font = "bold 20px Arial";
        c.fillText(p.tamano, x + 192, 161);
      }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.offset.x = 0.25; // deja una cara mirando al frente
  t.userData.guardada = true;
  e.texturas.set(clave, t);
  return t;
}

function letrero(lineas: string[], color: string, ancho: number, alto: number) {
  const px = Math.max(96, Math.round(ancho * 1100));
  const py = Math.round((px * alto) / ancho);
  const mapa = lienzo(px, py, (c) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(2, 2, px - 4, py - 4, py * 0.16);
    c.fill();
    c.fillStyle = "#ffffff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    lineas.forEach((l, i) => {
      c.font = `${i ? "" : "bold "}${Math.round((py / (lineas.length + 0.6)) * (i ? 0.82 : 1))}px Arial`;
      c.fillText(l, px / 2, (py * (i + 0.5 + (lineas.length > 1 ? 0.1 : 0))) / (lineas.length + (lineas.length > 1 ? 0.2 : 0)), px - 14);
    });
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: mapa, transparent: true }));
}

function liberar(grupo: THREE.Object3D) {
  grupo.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const mat of m.material ? ([] as THREE.Material[]).concat(m.material) : []) {
      const mapa = (mat as THREE.MeshStandardMaterial).map;
      if (mapa && !mapa.userData.guardada) mapa.dispose(); // las etiquetas se reutilizan
      mat.dispose();
    }
    if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) (m as unknown as THREE.InstancedMesh).dispose();
  });
}

const metal = () => new THREE.MeshStandardMaterial({ color: "#d7dce2", metalness: 0.9, roughness: 0.3 });

/** Piezas que forman un envase: lata (cilindro) o botella (cuerpo, etiqueta y tapa). */
function armar(p: Producto): { geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; dy: number }[] {
  const r = p.ancho / 200;
  const h = p.alto / 100;
  const papel = () => new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 });
  if (p.envase === "lata") return [{ geo: new THREE.CylinderGeometry(r, r, h, 26), mat: [papel(), metal(), metal()], dy: 0 }];
  const perfil = [[0, 0], [0.82, 0], [0.98, 0.035], [0.93, 0.1], [0.98, 0.16], [0.98, 0.6], [0.9, 0.69], [0.55, 0.8], [0.34, 0.87], [0.32, 0.96], [0, 0.96]].map(([x, y]) => new THREE.Vector2(x * r, (y - 0.5) * h));
  return [
    { geo: new THREE.LatheGeometry(perfil, 24), mat: new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 }), dy: 0 },
    { geo: new THREE.CylinderGeometry(r * 1.005, r * 1.005, h * 0.27, 26, 1, true), mat: papel(), dy: h * -0.12 },
    { geo: new THREE.CylinderGeometry(r * 0.37, r * 0.37, h * 0.055, 18), mat: new THREE.MeshStandardMaterial({ roughness: 0.35 }), dy: h * 0.48 },
  ];
}

export default function Anaquel3D({
  acomodo,
  vista,
  resaltar,
  tintes,
  onSeleccion,
  capturar,
}: {
  acomodo: Acomodo;
  vista: Vista;
  resaltar: Set<string> | null; // productos a color; el resto queda en gris
  tintes: Record<string, string> | null; // color por producto cuando se ve por fabricante, ventas, etc.
  onSeleccion: (id: string | null) => void;
  capturar: React.RefObject<(() => string) | null>;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const escena = useRef<Escena | null>(null);
  const elegir = useRef(onSeleccion);
  elegir.current = onSeleccion;

  const encuadrar = (e: Escena, v: Vista) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(e.camera.fov / 2));
    const giro = v === "frente" ? 0 : THREE.MathUtils.degToRad(28);
    const sube = v === "frente" ? 0.04 : 0.2;
    // A los lados queda sitio para los letreros de tamaño; en ángulo el mueble ocupa más.
    const dist = (Math.max((e.alto + 0.3) / 2 / tan, (e.ancho + 0.55) / 2 / (tan * e.camera.aspect)) + 0.25) * (v === "frente" ? 1 : 1.14);
    e.controls.target.set(0, e.alto / 2 + 0.04, 0);
    e.camera.position.set(Math.sin(giro) * dist, e.alto / 2 + sube * dist, Math.cos(giro) * dist);
    e.controls.update();
    e.sucio = true;
  };

  /** Coloca los envases. `t` = segundos desde que empezó la animación de llenado. */
  const colocar = (e: Escena, t: number) => {
    const m = new THREE.Matrix4();
    let falta = false;
    for (const s of e.surtido) {
      s.destinos.forEach((d, i) => {
        const p = THREE.MathUtils.clamp((t - ((d.x + e.ancho / 2) / e.ancho) * 0.7) / 0.45, 0, 1);
        if (p < 1) falta = true;
        const suave = 1 - Math.pow(1 - p, 3);
        for (const parte of s.partes) {
          m.makeScale(p ? 1 : 0, p ? 1 : 0, p ? 1 : 0).setPosition(d.x, d.y + parte.dy + (1 - suave) * 0.14, d.z + (s.adelante ? 0.035 : 0));
          parte.malla.setMatrixAt(i, m);
        }
      });
      for (const parte of s.partes) parte.malla.instanceMatrix.needsUpdate = true;
    }
    return falta;
  };

  // Montaje: cámara, luces y control con el ratón o el dedo.
  useEffect(() => {
    const el = caja.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    } catch {
      el.textContent = "Este navegador no puede mostrar la vista en 3D.";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false; // las sombras solo cambian al acomodar
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f4f6fb");
    const pmrem = new THREE.PMREMGenerator(renderer);
    const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = ambiente.texture;
    scene.environmentIntensity = 0.55;

    const sol = new THREE.DirectionalLight(0xffffff, 1.5);
    sol.position.set(1.4, 3.2, 3);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -3.2, right: 3.2, top: 3, bottom: -1 });
    sol.shadow.bias = -0.0005;
    scene.add(sol, new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.7));

    const piso = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.ShadowMaterial({ opacity: 0.12 }));
    piso.rotation.x = -Math.PI / 2;
    piso.receiveShadow = true;
    scene.add(piso);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 0.5;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI / 2;
    controls.minAzimuthAngle = -Math.PI / 2.4;
    controls.maxAzimuthAngle = Math.PI / 2.4;

    const contenido = new THREE.Group();
    scene.add(contenido);
    const e: Escena = { renderer, camera, controls, contenido, surtido: [], texturas: new Map(), inicio: 0, ancho: 2.4, alto: 1.2, sucio: true };
    escena.current = e;
    capturar.current = () => {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL("image/png");
    };

    const medir = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      encuadrar(e, el.dataset.vista as Vista);
    };
    const observador = new ResizeObserver(medir);
    observador.observe(el);

    // Clic (sin arrastrar) sobre un envase: muestra su detalle.
    const rayo = new THREE.Raycaster();
    let abajo = [0, 0];
    const presionar = (ev: PointerEvent) => (abajo = [ev.clientX, ev.clientY]);
    const soltar = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - abajo[0], ev.clientY - abajo[1]) > 5) return;
      const r = renderer.domElement.getBoundingClientRect();
      rayo.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
      const golpe = rayo.intersectObjects(e.surtido.flatMap((s) => s.partes.map((x) => x.malla)))[0];
      const dueno = golpe && e.surtido.find((s) => s.partes.some((x) => x.malla === golpe.object));
      elegir.current(dueno ? dueno.p.id : null);
    };
    renderer.domElement.addEventListener("pointerdown", presionar);
    renderer.domElement.addEventListener("pointerup", soltar);

    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setAnimationLoop(() => {
      // Los envases "caen" a su lugar, de izquierda a derecha.
      const llenando = e.inicio !== 0;
      if (llenando && !colocar(e, quieto ? 9 : (performance.now() - e.inicio) / 1000)) {
        e.surtido.forEach((s) => s.partes.forEach((x) => x.malla.computeBoundingSphere()));
        e.inicio = 0;
        renderer.shadowMap.needsUpdate = true;
        e.sucio = true;
      }
      const girando = controls.update();
      if (llenando || girando || e.sucio) {
        e.sucio = false;
        renderer.render(scene, camera);
      }
    });

    return () => {
      observador.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      liberar(scene);
      e.texturas.forEach((t) => t.dispose());
      ambiente.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      escena.current = null;
    };
  }, [capturar]);

  // Mueble, envases y letreros: se rehacen cuando cambia el acomodo.
  useEffect(() => {
    const e = escena.current;
    if (!e) return;
    liberar(e.contenido);
    e.contenido.clear();

    const { categoria, repisas } = acomodo;
    const ancho = acomodo.anchoCm / 100;
    const ultima = repisas[repisas.length - 1];
    const alto = (ultima.y + ultima.alto) / 100;
    const grueso = Math.max(...categoria.productos.map((p) => p.ancho)) / 100;
    const fondo = grueso * categoria.fondo + 0.04;
    const cambioTamano = ancho !== e.ancho || alto !== e.alto;
    e.ancho = ancho;
    e.alto = alto;

    const mueble = new THREE.MeshStandardMaterial({ color: "#e5e9f0", roughness: 0.55, metalness: 0.15 });
    const tabla = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material = mueble) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      e.contenido.add(o);
    };
    const base = repisas[0].y / 100;
    tabla(ancho + 0.06, alto, 0.02, 0, alto / 2, -fondo / 2 - 0.01);
    for (const lado of [-1, 1]) tabla(0.025, alto, fondo, lado * (ancho / 2 + 0.018), alto / 2, 0);
    tabla(ancho + 0.06, base - 0.015, fondo + 0.02, 0, (base - 0.015) / 2, 0.01);
    tabla(ancho + 0.06, 0.025, fondo, 0, alto + 0.01, 0);

    const colorGrupo = (id: string) => categoria.grupos.find((g) => g.id === id)!.color;
    for (const r of repisas) {
      const y = r.y / 100;
      tabla(ancho, 0.015, fondo, 0, y - 0.0075, 0);
      // Cenefa del color del bloque en el filo de cada repisa
      for (const b of acomodo.bloques) {
        if (!b.ancho) continue;
        tabla(Math.max(0.004, b.ancho / 100 - 0.004), 0.022, 0.006, -ancho / 2 + (b.x + b.ancho / 2) / 100, y - 0.011, fondo / 2 + 0.004, new THREE.MeshStandardMaterial({ color: colorGrupo(b.id), roughness: 0.5 }));
      }
      if (r.nombre) {
        const l = letrero([r.nombre], "#475569", 0.17, 0.07);
        l.position.set(-ancho / 2 - 0.13, y + 0.07, fondo / 2);
        e.contenido.add(l);
      }
    }
    for (const b of acomodo.bloques) {
      if (b.ancho < acomodo.anchoCm * 0.045) continue;
      const l = letrero([categoria.grupos.find((g) => g.id === b.id)!.nombre, `${Math.round((100 * b.ancho) / acomodo.anchoCm)} %`], colorGrupo(b.id), b.ancho / 100 - 0.008, 0.11);
      l.position.set(-ancho / 2 + (b.x + b.ancho / 2) / 100, alto + 0.09, fondo / 2);
      e.contenido.add(l);
    }

    e.surtido = [];
    for (const p of categoria.productos) {
      const columnas = acomodo.columnas.filter((c) => c.p.id === p.id);
      if (!columnas.length) continue;
      const radio = p.ancho / 200;
      const destinos = columnas.flatMap((c) =>
        Array.from({ length: categoria.fondo }, (_, k) => new THREE.Vector3(-ancho / 2 + c.x / 100, (repisas[c.nivel].y + p.alto / 2) / 100, fondo / 2 - radio - 0.012 - k * (radio * 2 + 0.002))),
      );
      const partes = armar(p).map(({ geo, mat, dy }) => {
        const malla = new THREE.InstancedMesh(geo, mat, destinos.length);
        malla.castShadow = malla.receiveShadow = true;
        malla.frustumCulled = false;
        e.contenido.add(malla);
        return { malla, dy };
      });
      e.surtido.push({ p, partes, destinos, adelante: false });
    }
    e.inicio = performance.now();
    e.renderer.shadowMap.needsUpdate = true;
    if (cambioTamano) encuadrar(e, caja.current!.dataset.vista as Vista);
  }, [acomodo]);

  // Colores: etiqueta normal, tinte por criterio o gris para lo que no está en el filtro.
  useEffect(() => {
    const e = escena.current;
    if (!e) return;
    for (const s of e.surtido) {
      const apagado = resaltar !== null && !resaltar.has(s.p.id);
      s.adelante = resaltar !== null && !apagado;
      const color = tintes?.[s.p.id] ?? s.p.color;
      const mapa = etiqueta(e, s.p, color, apagado);
      const pintar = (m: THREE.MeshStandardMaterial) => {
        m.map = mapa;
        m.needsUpdate = true;
      };
      const mats = s.partes.map((x) => x.malla.material);
      if (s.p.envase === "lata") {
        const [lado, ...tapas] = mats[0] as THREE.MeshStandardMaterial[];
        pintar(lado);
        tapas.forEach((t) => t.color.set(apagado ? "#e8eaee" : "#d7dce2"));
      } else {
        const [cuerpo, banda, tapa] = mats as THREE.MeshStandardMaterial[];
        cuerpo.color.set(apagado ? "#dde1e6" : (tintes?.[s.p.id] ?? LIQUIDO[s.p.grupo] ?? s.p.color));
        pintar(banda);
        tapa.color.set(apagado ? GRIS : color);
      }
    }
    if (!e.inicio) {
      colocar(e, 9);
      e.renderer.shadowMap.needsUpdate = true;
    }
    e.sucio = true;
  }, [acomodo, resaltar, tintes]);

  useEffect(() => {
    if (escena.current) encuadrar(escena.current, vista);
  }, [vista]);

  return <div ref={caja} data-vista={vista} className="h-full w-full cursor-grab touch-none overflow-hidden rounded-xl active:cursor-grabbing [&>canvas]:h-full [&>canvas]:w-full" />;
}
