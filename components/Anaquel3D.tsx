"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GRIS, LIQUIDO, armar, lienzo, pintarEtiqueta, type Pieza } from "@/components/envases3d";
import { BASE_MUEBLE, type Acomodo, type Producto } from "@/lib/anaquel";

// Anaquel en 3D. Medidas: 1 unidad = 1 metro.

export type Vista = "frente" | "angulo";

type Parte = { malla: THREE.InstancedMesh; dy: number; papel: Pieza["papel"] };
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
  remate: number; // lo que sobresale arriba del mueble
  sucio: boolean; // solo se vuelve a dibujar cuando algo cambió
};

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

function guardada(e: Escena, clave: string, crear: () => THREE.CanvasTexture) {
  let t = e.texturas.get(clave);
  if (!t) {
    t = crear();
    t.userData.guardada = true;
    e.texturas.set(clave, t);
  }
  return t;
}

function plano(mapa: THREE.Texture, ancho: number, alto: number) {
  return new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: mapa, transparent: true, toneMapped: false }));
}

/** Letrero de color con una o dos líneas. */
function letrero(lineas: string[], color: string, ancho: number, alto: number, texto = "#ffffff") {
  const px = Math.max(96, Math.round(ancho * 1300));
  const py = Math.round((px * alto) / ancho);
  return plano(
    lienzo(px, py, (c) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(2, 2, px - 4, py - 4, py * 0.16);
      c.fill();
      c.fillStyle = texto;
      c.textAlign = "center";
      c.textBaseline = "middle";
      const renglon = py / (lineas.length + 0.25);
      lineas.forEach((l, i) => {
        c.font = `${i ? "" : "bold "}${Math.round(renglon * (i ? 0.7 : 0.86))}px Arial`;
        c.fillText(l, px / 2, renglon * (i + 0.65), px - 14);
      });
    }),
    ancho,
    alto,
  );
}

/** Etiqueta de precio del filo de la repisa. */
function precio(p: Producto) {
  return lienzo(320, 112, (c) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 320, 112);
    c.fillStyle = p.color;
    c.fillRect(0, 0, 320, 12);
    c.fillStyle = "#111827";
    c.textAlign = "left";
    c.font = "bold 27px Arial";
    c.fillText(p.marca, 12, 46, 296);
    c.font = "22px Arial";
    c.fillStyle = "#4b5563";
    c.fillText(p.envase === "botella" || p.tamano === "355 ml" ? p.tamano : `${p.variedad} ${p.tamano}`, 12, 74, 190);
    c.fillStyle = "#111827";
    c.textAlign = "right";
    c.font = "bold 54px Arial";
    c.fillText(`$${p.precio.toFixed(2)}`, 308, 102);
  });
}

/** Señal "altura de los ojos" con un ojo dibujado. */
function senalOjos() {
  return plano(
    lienzo(256, 256, (c) => {
      c.fillStyle = "#f59e0b";
      c.beginPath();
      c.roundRect(4, 4, 248, 248, 30);
      c.fill();
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(40, 92);
      c.quadraticCurveTo(128, 18, 216, 92);
      c.quadraticCurveTo(128, 166, 40, 92);
      c.fill();
      c.fillStyle = "#b45309";
      c.beginPath();
      c.arc(128, 92, 30, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#ffffff";
      c.textAlign = "center";
      c.font = "bold 40px Arial";
      c.fillText("A LA ALTURA", 128, 190, 222);
      c.fillText("DE LOS OJOS", 128, 232, 222);
    }),
    0.2,
    0.2,
  );
}

export default function Anaquel3D({
  acomodo,
  vista,
  puertas,
  resaltar,
  tintes,
  fotos,
  onSeleccion,
  capturar,
}: {
  acomodo: Acomodo;
  vista: Vista;
  puertas: boolean; // refrigerador con puertas de vidrio
  resaltar: Set<string> | null; // productos a color; el resto queda en gris
  tintes: Record<string, string> | null; // color por producto cuando se ve por fabricante, ventas, etc.
  fotos: Record<string, HTMLImageElement>; // etiquetas cargadas por marca
  onSeleccion: (id: string | null) => void;
  capturar: React.RefObject<(() => string) | null>;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const escena = useRef<Escena | null>(null);
  const elegir = useRef(onSeleccion);
  elegir.current = onSeleccion;

  const encuadrar = (e: Escena, v: Vista) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(e.camera.fov / 2));
    const giro = v === "frente" ? 0 : THREE.MathUtils.degToRad(27);
    const sube = v === "frente" ? 0.02 : 0.14;
    // A los lados queda sitio para los letreros; en ángulo el mueble ocupa más.
    const centro = (e.alto + e.remate) / 2 - 0.03;
    const dist = (Math.max((e.alto + e.remate + 0.14) / 2 / tan, (e.ancho + 0.72) / 2 / (tan * e.camera.aspect)) + 0.25) * (v === "frente" ? 1 : 1.1);
    e.controls.target.set(0.06, centro, 0);
    e.camera.position.set(0.06 + Math.sin(giro) * dist, centro + sube * dist, Math.cos(giro) * dist);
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false; // las sombras solo cambian al acomodar
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#eef1f7");
    const pmrem = new THREE.PMREMGenerator(renderer);
    const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = ambiente.texture;
    scene.environmentIntensity = 0.6;

    const sol = new THREE.DirectionalLight(0xffffff, 1.6);
    sol.position.set(0.5, 3.4, 3);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -1 });
    sol.shadow.bias = -0.0004;
    scene.add(sol, new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.65));

    const piso = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.ShadowMaterial({ opacity: 0.1 }));
    piso.rotation.x = -Math.PI / 2;
    piso.receiveShadow = true;
    scene.add(piso);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 0.4;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI / 2;
    controls.minAzimuthAngle = -Math.PI / 2.4;
    controls.maxAzimuthAngle = Math.PI / 2.4;

    const contenido = new THREE.Group();
    scene.add(contenido);
    const e: Escena = { renderer, camera, controls, contenido, surtido: [], texturas: new Map(), inicio: 0, ancho: 2.4, alto: 1.7, remate: 0.17, sucio: true };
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

  // Mueble, envases, precios y letreros: se rehacen cuando cambia el acomodo.
  useEffect(() => {
    const e = escena.current;
    if (!e) return;
    liberar(e.contenido);
    e.contenido.clear();

    const { categoria, repisas, medidas } = acomodo;
    const ancho = medidas.ancho / 100;
    const alto = medidas.alto / 100;
    const fondo = medidas.fondo / 100;
    const frio = medidas.mueble === "refrigerador";
    const cabecera = medidas.mueble === "cabecera";
    const remate = cabecera || frio ? 0.36 : 0.17;
    const cambioTamano = ancho !== e.ancho || alto !== e.alto || remate !== e.remate;
    e.remate = remate;
    e.ancho = ancho;
    e.alto = alto;

    const estandar = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, ...extra });
    const tabla = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      e.contenido.add(o);
      return o;
    };
    const poner = (o: THREE.Object3D, x: number, y: number, z: number) => {
      o.position.set(x, y, z);
      e.contenido.add(o);
    };

    const exterior = frio ? "#1f2937" : cabecera ? "#31587f" : "#cfd6e0";
    const interior = frio ? "#f8fbff" : "#e9edf3";
    const base = BASE_MUEBLE / 100;

    // Respaldo (perforado en góndola y cabecera)
    const respaldo = estandar(interior);
    if (!frio) {
      const puntos = lienzo(64, 64, (c) => {
        c.fillStyle = "#ffffff";
        c.fillRect(0, 0, 64, 64);
        c.fillStyle = "#9aa6b8";
        c.beginPath();
        c.arc(32, 32, 7, 0, Math.PI * 2);
        c.fill();
      });
      puntos.wrapS = puntos.wrapT = THREE.RepeatWrapping;
      puntos.repeat.set(ancho / 0.045, alto / 0.045);
      respaldo.map = puntos;
    }
    tabla(ancho + 0.04, alto, 0.02, 0, alto / 2, -fondo / 2 - 0.01, respaldo);

    // Costados, zoclo y techo
    const lado = estandar(exterior, { roughness: 0.4, metalness: 0.45 });
    const grosor = frio ? 0.055 : 0.025;
    for (const s of [-1, 1]) tabla(grosor, alto + (frio ? 0.03 : 0), fondo + 0.03, s * (ancho / 2 + grosor / 2 + 0.004), alto / 2, 0, lado);
    tabla(ancho + 0.02, base - 0.015, fondo + 0.03, 0, (base - 0.015) / 2, 0.005, frio ? lado : estandar("#475569"));
    tabla(ancho + 2 * grosor, frio ? 0.05 : 0.025, fondo + 0.03, 0, alto + (frio ? 0.025 : 0.012), 0, lado);

    // Letrero superior de la cabecera o del refrigerador
    const colorGrupo = (id: string) => categoria.grupos.find((g) => g.id === id)!.color;
    let yBloques = alto + 0.095;
    if (cabecera || frio) {
      const titulo = letrero([frio ? "BEBIDAS BIEN FRÍAS" : "LO MÁS BUSCADO"], frio ? "#0ea5e9" : "#2f6690", ancho + 2 * grosor, 0.17);
      poner(titulo, 0, alto + 0.135, fondo / 2 + 0.017);
      tabla(ancho + 2 * grosor, 0.17, 0.02, 0, alto + 0.135, fondo / 2, lado);
      yBloques = alto + 0.295;
    }
    for (const b of acomodo.bloques) {
      if (b.ancho < medidas.ancho * 0.045) continue;
      poner(letrero([categoria.grupos.find((g) => g.id === b.id)!.nombre, `${Math.round((100 * b.ancho) / medidas.ancho)} %`], colorGrupo(b.id), b.ancho / 100 - 0.008, 0.11), -ancho / 2 + (b.x + b.ancho / 2) / 100, yBloques, fondo / 2);
    }

    // Repisas con su riel de precios
    const led = new THREE.MeshBasicMaterial({ color: "#dff3ff", toneMapped: false });
    repisas.forEach((r, nivel) => {
      const y = r.y / 100;
      tabla(ancho, frio ? 0.008 : 0.015, fondo, 0, y - (frio ? 0.004 : 0.0075), 0, frio ? estandar("#cbd5e1", { metalness: 0.9, roughness: 0.25 }) : estandar("#f1f4f8"));
      tabla(ancho, 0.05, 0.006, 0, y - 0.03, fondo / 2 + 0.004, estandar("#e2e8f0", { metalness: 0.6, roughness: 0.3 }));
      for (const b of acomodo.bloques) {
        if (!b.ancho) continue;
        tabla(Math.max(0.004, b.ancho / 100 - 0.004), 0.007, 0.004, -ancho / 2 + (b.x + b.ancho / 2) / 100, y - 0.0035, fondo / 2 + 0.008, estandar(colorGrupo(b.id)));
      }
      if (frio) tabla(ancho - 0.02, 0.008, 0.012, 0, y + r.alto / 100 - 0.016, fondo / 2 - 0.02, led.clone());
      if (r.nombre) poner(letrero([r.nombre], "#475569", 0.19, 0.07), -ancho / 2 - grosor - 0.13, y + 0.07, fondo / 2);

      // Una etiqueta de precio por cada tramo de un mismo producto
      const fila = acomodo.columnas.filter((c) => c.nivel === nivel).sort((a, b) => a.x - b.x);
      for (let i = 0; i < fila.length; ) {
        let j = i;
        while (j + 1 < fila.length && fila[j + 1].p.id === fila[i].p.id) j++;
        const p = fila[i].p;
        const tramo = (fila[j].x - fila[i].x + p.ancho) / 100;
        const w = Math.min(0.145, tramo - 0.004);
        poner(plano(guardada(e, `precio|${p.id}`, () => precio(p)), w, w * 0.35), -ancho / 2 + (fila[i].x - p.ancho / 2) / 100 + w / 2 + 0.002, y - 0.031, fondo / 2 + 0.0085);
        i = j + 1;
      }
    });

    // Marca de la altura de los ojos
    const ojos = repisas.filter((r) => r.zona === "ojos");
    if (ojos.length) {
      const desde = ojos[0].y / 100;
      const hasta = (ojos[ojos.length - 1].y + ojos[ojos.length - 1].alto) / 100;
      const x = ancho / 2 + grosor + 0.035;
      tabla(0.014, hasta - desde, 0.014, x, (desde + hasta) / 2, fondo / 2, new THREE.MeshBasicMaterial({ color: "#f59e0b", toneMapped: false }));
      poner(senalOjos(), x + 0.125, (desde + hasta) / 2, fondo / 2);
    }

    // Puertas de vidrio del refrigerador
    if (frio && puertas) {
      const cuantas = Math.max(1, Math.round(ancho / 0.75));
      const w = ancho / cuantas;
      const h = alto - base + 0.01;
      const marco = estandar("#111827", { metalness: 0.8, roughness: 0.25 });
      for (let i = 0; i < cuantas; i++) {
        const cx = -ancho / 2 + w * (i + 0.5);
        const z = fondo / 2 + 0.045;
        for (const s of [-1, 1]) tabla(0.018, h, 0.018, cx + s * (w / 2 - 0.009), base + h / 2, z, marco);
        for (const yy of [base + 0.009, base + h - 0.009]) tabla(w, 0.018, 0.018, cx, yy, z, marco);
        const vidrio = tabla(w - 0.036, h - 0.036, 0.004, cx, base + h / 2, z, new THREE.MeshPhysicalMaterial({ color: "#dbeafe", transparent: true, opacity: 0.09, roughness: 0.02, clearcoat: 1, depthWrite: false, envMapIntensity: 2 }));
        vidrio.castShadow = false;
        tabla(0.014, h * 0.35, 0.022, cx + w / 2 - 0.045, base + h * 0.55, z + 0.025, estandar("#e5e7eb", { metalness: 0.95, roughness: 0.2 }));
      }
    }

    // Envases
    e.surtido = [];
    for (const p of categoria.productos) {
      const columnas = acomodo.columnas.filter((c) => c.p.id === p.id);
      if (!columnas.length) continue;
      const radio = p.ancho / 200;
      const destinos = columnas.flatMap((c) =>
        Array.from({ length: c.apilado }, (_, piso) =>
          Array.from({ length: acomodo.profundidad(p) }, (_, k) =>
            new THREE.Vector3(-ancho / 2 + c.x / 100, (repisas[c.nivel].y + p.alto / 2 + piso * p.alto) / 100, fondo / 2 - radio - 0.012 - k * (radio * 2 + 0.001)),
          ),
        ).flat(),
      );
      const partes = armar(p).map(({ geo, mat, dy, papel }) => {
        const malla = new THREE.InstancedMesh(geo, mat, destinos.length);
        malla.castShadow = papel !== "plastico";
        malla.receiveShadow = papel !== "plastico";
        malla.frustumCulled = false;
        e.contenido.add(malla);
        return { malla, dy, papel };
      });
      e.surtido.push({ p, partes, destinos, adelante: false });
    }
    e.inicio = performance.now();
    e.renderer.shadowMap.needsUpdate = true;
    if (cambioTamano) encuadrar(e, caja.current!.dataset.vista as Vista);
  }, [acomodo, puertas]);

  // Colores: etiqueta normal, tinte por criterio o gris para lo que no está en el filtro.
  useEffect(() => {
    const e = escena.current;
    if (!e) return;
    for (const s of e.surtido) {
      const apagado = resaltar !== null && !resaltar.has(s.p.id);
      s.adelante = resaltar !== null && !apagado;
      const tinte = tintes?.[s.p.id];
      const color = tinte ?? s.p.color;
      const foto = tinte ? undefined : fotos[s.p.marca];
      const mapa = guardada(e, `${s.p.id}|${color}|${apagado}|${foto?.src.length ?? 0}`, () => pintarEtiqueta(s.p, color, apagado, foto));
      for (const parte of s.partes) {
        const m = parte.malla.material as THREE.MeshStandardMaterial;
        if (parte.papel === "etiqueta") {
          m.map = mapa;
          m.needsUpdate = true;
        } else if (parte.papel === "liquido") m.color.set(apagado ? "#dde1e6" : (tinte ?? LIQUIDO[s.p.grupo] ?? s.p.color));
        else if (parte.papel === "tapa") m.color.set(apagado ? GRIS : color);
        else if (parte.papel === "metal") m.color.set(apagado ? "#eceef2" : "#dfe3e8");
      }
    }
    if (!e.inicio) {
      colocar(e, 9);
      e.renderer.shadowMap.needsUpdate = true;
    }
    e.sucio = true;
  }, [acomodo, puertas, resaltar, tintes, fotos]);

  useEffect(() => {
    if (escena.current) encuadrar(escena.current, vista);
  }, [vista]);

  return <div ref={caja} data-vista={vista} className="h-full w-full cursor-grab touch-none overflow-hidden rounded-xl active:cursor-grabbing [&>canvas]:h-full [&>canvas]:w-full" />;
}
