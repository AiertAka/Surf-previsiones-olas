// Mini web de la previsión de surf.
// Lee window.PREVISION, que escribe el notebook 09 en web/datos/prevision.js, y pinta:
//  - un resumen con la mejor nota de cada día y spot,
//  - para cada spot, una tabla por horas y una gráfica de la altura al romper y la marea.

(function () {
  "use strict";

  const DATOS = window.PREVISION;
  const DIAS_SEMANA = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const DIAS_LARGO = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const CARDINALES = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"];
  const MAREA_TEXTO = { todas: "Todas las mareas", baja: "Marea baja", baja_si_pequeno: "Baja si hay poco mar" };
  const TIPO_VIENTO = { "de tierra": "terral", "cruzado": "cruzado", "de mar": "de mar", "calma": "calma" };
  const NOTA_TEXTO = { 1: "Malo", 2: "Flojo", 3: "Aceptable", 4: "Bueno", 5: "Muy bueno" };

  const estado = { vista: "resumen", spot: null, paso: 3, unidad: "kmh", soloLuz: true };

  // ---------- Utilidades ----------

  function el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined && texto !== null) nodo.textContent = texto;
    return nodo;
  }

  function partirFecha(texto) {
    // "2026-12-20T09:00" en hora local, sin pasar por zonas horarias
    const [d, h] = texto.split("T");
    const [anio, mes, dia] = d.split("-").map(Number);
    const [hora, minuto] = (h || "00:00").split(":").map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia, hora, minuto));
    return { dia: d, hora, diaSemana: fecha.getUTCDay(), diaMes: dia, mes, ms: fecha.getTime() };
  }

  function etiquetaDia(textoDia, largo) {
    const f = partirFecha(textoDia + "T00:00");
    const nombres = largo ? DIAS_LARGO : DIAS_SEMANA;
    return `${nombres[f.diaSemana]} ${f.diaMes}/${f.mes}`;
  }

  function cardinal(grados) {
    if (grados === null || grados === undefined) return "";
    return CARDINALES[Math.round(((grados % 360) + 360) % 360 / 22.5) % 16];
  }

  function mezclar(paleta, valor) {
    // paleta: [[valor, [r, g, b]], ...] ordenada por valor
    if (valor === null || valor === undefined || Number.isNaN(valor)) return null;
    if (valor <= paleta[0][0]) return paleta[0][1];
    for (let i = 1; i < paleta.length; i++) {
      const [v1, c1] = paleta[i];
      const [v0, c0] = paleta[i - 1];
      if (valor <= v1) {
        const t = (valor - v0) / (v1 - v0);
        return c0.map((c, k) => Math.round(c + t * (c1[k] - c)));
      }
    }
    return paleta[paleta.length - 1][1];
  }

  function pintar(nodo, rgb) {
    if (!rgb) return;
    nodo.style.backgroundColor = `rgb(${rgb.join(",")})`;
    const luz = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    nodo.style.color = luz < 0.55 ? "#fff" : "#1c2b36";
  }

  const PALETA_OLA = [[0, [240, 248, 255]], [0.5, [200, 228, 247]], [1, [140, 198, 236]], [1.5, [80, 160, 220]],
    [2.5, [30, 110, 190]], [3.5, [20, 60, 150]], [5, [70, 20, 120]]];
  const PALETA_PERIODO = [[4, [250, 250, 250]], [8, [225, 236, 245]], [11, [190, 215, 240]], [14, [150, 180, 235]],
    [17, [120, 130, 220]], [20, [100, 80, 190]]];
  const PALETA_VIENTO = [[0, [255, 255, 255]], [8, [220, 248, 225]], [15, [150, 230, 150]], [22, [240, 240, 110]],
    [30, [250, 190, 80]], [40, [240, 110, 80]], [55, [210, 50, 120]], [75, [140, 40, 160]]]; // km/h
  const COLOR_NOTA = { 1: [242, 208, 204], 2: [251, 227, 166], 3: [220, 239, 162], 4: [153, 217, 140], 5: [52, 168, 83] };

  function viento(ms) {
    if (ms === null || ms === undefined) return null;
    return estado.unidad === "kn" ? ms * 1.94384 : ms * 3.6;
  }

  function flecha(direccionDesde, color) {
    // Las direcciones son "de dónde viene"; la flecha apunta hacia dónde va
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 20 20");
    svg.setAttribute("class", "flecha");
    const g = document.createElementNS(ns, "g");
    g.setAttribute("transform", `rotate(${(direccionDesde + 180) % 360} 10 10)`);
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M10 2 L15 11 L11 9.5 L11 18 L9 18 L9 9.5 L5 11 Z");
    p.setAttribute("fill", color);
    g.appendChild(p);
    svg.appendChild(g);
    return svg;
  }

  function estrellas(nota) {
    return "★".repeat(nota) + "☆".repeat(5 - nota);
  }

  // ---------- Cabecera, pestañas y leyenda ----------

  function pintarCabecera() {
    const info = document.getElementById("info-prevision");
    info.textContent = "";
    const generada = new Date(DATOS.generada_utc);
    const texto = generada.toLocaleString("es-ES", {
      timeZone: "Europe/Madrid", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit",
    });
    info.appendChild(el("div", null, `Previsión del ${texto}`));
    const fuente = DATOS.fuente_oleaje === "copernicus" ? "Copernicus IBI" : "Météo-France (Open-Meteo)";
    info.appendChild(el("div", null, `Oleaje: ${fuente}`));
  }

  function pintarPestanas() {
    const nav = document.getElementById("pestanas");
    nav.textContent = "";
    const crear = (texto, activo, alPulsar) => {
      const b = el("button", activo ? "activo" : "", texto);
      b.type = "button";
      b.addEventListener("click", alPulsar);
      nav.appendChild(b);
    };
    crear("Resumen", estado.vista === "resumen", () => irA("resumen"));
    Object.entries(DATOS.spots).forEach(([clave, s]) => {
      crear(s.nombre, estado.vista === "spot" && estado.spot === clave, () => irA(clave));
    });
  }

  function pintarLeyenda() {
    const ley = document.getElementById("leyenda");
    ley.textContent = "";
    ley.appendChild(el("span", null, "Nota:"));
    for (let n = 1; n <= 5; n++) {
      const m = el("span", "muestra", `${n} ${NOTA_TEXTO[n]}`);
      pintar(m, COLOR_NOTA[n]);
      ley.appendChild(m);
    }
  }

  // ---------- Vista resumen ----------

  function pintarResumen() {
    const tabla = document.getElementById("tabla-resumen");
    tabla.textContent = "";
    const dias = [...new Set(Object.values(DATOS.spots).flatMap((s) => s.dias.map((d) => d.dia)))].sort();

    const cab = el("thead");
    const filaCab = el("tr");
    filaCab.appendChild(el("th", "spot", "Spot"));
    dias.forEach((d) => filaCab.appendChild(el("th", null, etiquetaDia(d))));
    cab.appendChild(filaCab);
    tabla.appendChild(cab);

    const cuerpo = el("tbody");
    Object.entries(DATOS.spots).forEach(([clave, s]) => {
      const fila = el("tr");
      const th = el("th", "spot");
      const boton = el("button", null, s.nombre);
      boton.type = "button";
      boton.addEventListener("click", () => irA(clave));
      th.appendChild(boton);
      fila.appendChild(th);
      dias.forEach((d) => {
        const info = s.dias.find((x) => x.dia === d);
        const td = el("td", "celda-nota");
        if (info) {
          pintar(td, COLOR_NOTA[info.nota]);
          td.appendChild(el("span", "num", info.nota));
          td.appendChild(el("span", "det", `${info.hora} · ${info.rompiente_m.toFixed(1)} m`));
          td.title = `${s.nombre}, ${etiquetaDia(d, true)}: ${NOTA_TEXTO[info.nota]} a las ${info.hora}`;
          td.addEventListener("click", () => irA(clave, d));
        } else {
          td.textContent = "–";
        }
        fila.appendChild(td);
      });
      cuerpo.appendChild(fila);
    });
    tabla.appendChild(cuerpo);
  }

  // ---------- Vista de un spot ----------

  function pintarFicha(s) {
    document.getElementById("spot-nombre").textContent = s.nombre;
    document.getElementById("spot-comentario").textContent = s.comentario || "";
    const lista = document.getElementById("spot-datos");
    lista.textContent = "";
    const dato = (titulo, valor) => {
      const li = el("li");
      li.appendChild(el("b", null, valor));
      li.appendChild(document.createTextNode(titulo));
      lista.appendChild(li);
    };
    dato("ideal al romper", `${s.rompiente_ideal_m[0].toFixed(1)}–${s.rompiente_ideal_m[1].toFixed(1)} m`);
    dato("funciona entre", `${s.rompiente_limites_m[0].toFixed(1)}–${s.rompiente_limites_m[1].toFixed(1)} m`);
    dato("marea", MAREA_TEXTO[s.marea_buena] || s.marea_buena);
    dato("mira al", cardinal(s.orientacion_costa));
  }

  function pintarTarjetas(clave, s) {
    const caja = document.getElementById("tarjetas-dias");
    caja.textContent = "";
    s.dias.forEach((d) => {
      const t = el("button", "tarjeta-dia");
      t.type = "button";
      t.appendChild(el("div", "nombre-dia", etiquetaDia(d.dia)));
      const nota = el("div", "nota-grande", d.nota);
      pintar(nota, COLOR_NOTA[d.nota]);
      t.appendChild(nota);
      t.appendChild(el("div", "estrellas", estrellas(d.nota)));
      t.appendChild(el("div", "det", `mejor a las ${d.hora}`));
      t.appendChild(el("div", "det", `${d.rompiente_m.toFixed(1)} m al romper`));
      t.addEventListener("click", () => irA(clave, d.dia));
      caja.appendChild(t);
    });
  }

  function horasVisibles(s) {
    return s.horas.filter((h) => {
      const f = partirFecha(h.hora_local);
      if (estado.soloLuz && !h.con_luz) return false;
      return f.hora % estado.paso === 0;
    });
  }

  function pintarTablaHoras(s) {
    const tabla = document.getElementById("tabla-horas");
    tabla.textContent = "";
    const horas = horasVisibles(s);
    const unidad = estado.unidad === "kn" ? "nudos" : "km/h";

    // Fila de días (celdas que abarcan todas las horas del día)
    const filaDia = el("tr", "dia");
    filaDia.appendChild(el("th", "fila", ""));
    const grupos = [];
    horas.forEach((h) => {
      const d = h.hora_local.slice(0, 10);
      if (!grupos.length || grupos[grupos.length - 1].dia !== d) grupos.push({ dia: d, n: 0 });
      grupos[grupos.length - 1].n++;
    });
    grupos.forEach((g) => {
      const th = el("th", null, etiquetaDia(g.dia, g.n >= 3));
      th.colSpan = g.n;
      th.id = `dia-${g.dia}`;
      filaDia.appendChild(th);
    });
    tabla.appendChild(filaDia);

    const filas = [
      { titulo: "Hora", clase: "hora", celda: (h, td) => { td.textContent = String(partirFecha(h.hora_local).hora).padStart(2, "0") + "h"; } },
      { titulo: "Nota", sub: "1 a 5", clase: "nota", celda: (h, td) => { td.textContent = h.nota; pintar(td, COLOR_NOTA[h.nota]); td.title = NOTA_TEXTO[h.nota]; } },
      { titulo: "Ola al romper", sub: "m, en el pico", celda: (h, td) => { td.textContent = h.rompiente_m?.toFixed(1); pintar(td, mezclar(PALETA_OLA, h.rompiente_m)); } },
      { titulo: "Swell en el spot", sub: "m, antes de romper", celda: (h, td) => { td.textContent = h.swell_spot_m?.toFixed(1); pintar(td, mezclar(PALETA_OLA, h.swell_spot_m)); } },
      { titulo: "Swell mar abierto", sub: "m", celda: (h, td) => { td.textContent = h.swell_mar_m?.toFixed(1); pintar(td, mezclar(PALETA_OLA, h.swell_mar_m)); } },
      { titulo: "Periodo", sub: "s", celda: (h, td) => { td.textContent = h.periodo_s?.toFixed(0); pintar(td, mezclar(PALETA_PERIODO, h.periodo_s)); } },
      { titulo: "Dirección swell", sub: "de dónde viene", celda: (h, td) => {
        if (h.swell_dir === null) return;
        td.appendChild(flecha(h.swell_dir, "#0b6e99"));
        td.appendChild(el("span", "cardinal", cardinal(h.swell_dir)));
        td.title = `${h.swell_dir}°`;
      } },
      { titulo: "Viento", sub: unidad, celda: (h, td) => { const v = viento(h.viento_ms); td.textContent = v?.toFixed(0); pintar(td, mezclar(PALETA_VIENTO, h.viento_ms * 3.6)); } },
      { titulo: "Rachas", sub: unidad, celda: (h, td) => { const v = viento(h.rachas_ms); td.textContent = v?.toFixed(0); pintar(td, mezclar(PALETA_VIENTO, h.rachas_ms * 3.6)); } },
      { titulo: "Dirección viento", sub: "terral / cruzado / de mar", celda: (h, td) => {
        if (h.viento_dir === null) return;
        td.appendChild(flecha(h.viento_dir, "#33424d"));
        const tipo = TIPO_VIENTO[h.tipo_viento] || h.tipo_viento;
        td.appendChild(el("span", `tipo-viento ${h.tipo_viento.replace(" ", "-")}`, tipo));
        td.title = `${cardinal(h.viento_dir)} (${h.viento_dir}°)`;
      } },
      { titulo: "Marea", sub: "m sobre el nivel medio", celda: (h, td) => {
        const barra = el("div", "barra-marea");
        const relleno = el("span");
        relleno.style.height = `${Math.round((h.marea ?? 0) * 100)}%`;
        barra.appendChild(relleno);
        td.appendChild(barra);
        td.appendChild(el("span", "cardinal", h.marea_m === null ? "" : (Math.abs(h.marea_m) < 0.05 ? 0 : h.marea_m).toFixed(1)));
        td.title = h.marea < 0.25 ? "cerca de bajamar" : h.marea > 0.75 ? "cerca de pleamar" : "a media marea";
      } },
    ];

    // Una fila sin ningún dato (por ejemplo, rachas si la fuente no las da) no se muestra
    const campos = { "Rachas": "rachas_ms", "Swell mar abierto": "swell_mar_m", "Periodo": "periodo_s" };
    const conDatos = (f) => !campos[f.titulo] || horas.some((h) => h[campos[f.titulo]] !== null && h[campos[f.titulo]] !== undefined);

    filas.filter(conDatos).forEach((f) => {
      const tr = el("tr", f.clase || "");
      const th = el("th", "fila", f.titulo);
      if (f.sub) th.appendChild(el("small", null, f.sub));
      tr.appendChild(th);
      let diaAnterior = null;
      horas.forEach((h) => {
        const td = el("td", f.clase || "");
        if (!h.con_luz && f.clase !== "nota") td.classList.add("noche");
        const d = h.hora_local.slice(0, 10);
        if (diaAnterior !== null && d !== diaAnterior) td.classList.add("inicio-dia");
        diaAnterior = d;
        f.celda(h, td);
        tr.appendChild(td);
      });
      tabla.appendChild(tr);
    });
  }

  function pintarGrafica(s) {
    const caja = document.getElementById("grafica");
    caja.textContent = "";
    const ns = "http://www.w3.org/2000/svg";
    const horas = s.horas;
    if (!horas.length) return;

    const ancho = 1100, alto = 330, izq = 46, der = 14, arriba = 22;
    const altoOla = 190, altoNota = 12, altoMarea = 60, hueco = 16;
    const yNota = arriba + altoOla + 6;
    const yMarea = yNota + altoNota + hueco;
    const t0 = partirFecha(horas[0].hora_local).ms;
    const t1 = partirFecha(horas[horas.length - 1].hora_local).ms;
    const x = (ms) => izq + ((ms - t0) / (t1 - t0)) * (ancho - izq - der);
    const maxOla = Math.max(s.rompiente_limites_m[1] * 1.15, ...horas.map((h) => h.rompiente_m || 0)) * 1.05;
    const yOla = (m) => arriba + altoOla - (m / maxOla) * altoOla;
    const mareas = horas.map((h) => h.marea_m ?? 0);
    const mMin = Math.min(...mareas), mMax = Math.max(...mareas);
    const yM = (m) => yMarea + altoMarea - ((m - mMin) / (mMax - mMin || 1)) * altoMarea;
    const paso = (ancho - izq - der) / (horas.length - 1);

    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", `0 0 ${ancho} ${alto}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `Altura al romper y marea en ${s.nombre}`);
    const nuevo = (tipo, attrs, texto) => {
      const n = document.createElementNS(ns, tipo);
      Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
      if (texto !== undefined) n.textContent = texto;
      svg.appendChild(n);
      return n;
    };

    // Noches
    horas.forEach((h) => {
      if (!h.con_luz) {
        const xm = x(partirFecha(h.hora_local).ms);
        nuevo("rect", { x: xm - paso / 2, y: arriba, width: paso + 0.5, height: yMarea + altoMarea - arriba, fill: "#eef1f4" });
      }
    });

    // Rango ideal
    nuevo("rect", {
      x: izq, width: ancho - izq - der, y: yOla(s.rompiente_ideal_m[1]),
      height: yOla(s.rompiente_ideal_m[0]) - yOla(s.rompiente_ideal_m[1]), fill: "#34a853", opacity: 0.13,
    });
    nuevo("text", { x: ancho - der - 4, y: yOla(s.rompiente_ideal_m[1]) - 4, "text-anchor": "end" }, "rango ideal");

    // Ejes y rejilla de alturas
    for (let m = 0; m <= maxOla; m += maxOla > 4 ? 1 : 0.5) {
      nuevo("line", { x1: izq, x2: ancho - der, y1: yOla(m), y2: yOla(m), stroke: "#dde5ea", "stroke-width": 1 });
      nuevo("text", { x: izq - 6, y: yOla(m) + 4, "text-anchor": "end" }, `${m.toFixed(1)} m`);
    }

    // Separación y nombre de cada día
    horas.forEach((h) => {
      const f = partirFecha(h.hora_local);
      if (f.hora === 0) {
        const xm = x(f.ms);
        nuevo("line", { x1: xm, x2: xm, y1: arriba - 14, y2: yMarea + altoMarea, stroke: "#9fb2bf", "stroke-width": 1 });
      }
      if (f.hora === 12) {
        nuevo("text", { x: x(f.ms), y: arriba - 6, "text-anchor": "middle", style: "font-weight:600;fill:#1c2b36" },
          etiquetaDia(h.hora_local.slice(0, 10)));
      }
    });

    // Línea de altura al romper
    const puntos = horas.map((h) => `${x(partirFecha(h.hora_local).ms).toFixed(1)},${yOla(h.rompiente_m || 0).toFixed(1)}`);
    nuevo("polygon", {
      points: `${izq},${yOla(0)} ${puntos.join(" ")} ${ancho - der},${yOla(0)}`, fill: "#2aa7d6", opacity: 0.25,
    });
    nuevo("polyline", { points: puntos.join(" "), fill: "none", stroke: "#0b6e99", "stroke-width": 2.2 });

    // Franja de notas
    horas.forEach((h) => {
      const xm = x(partirFecha(h.hora_local).ms);
      const c = COLOR_NOTA[h.nota];
      nuevo("rect", { x: xm - paso / 2, y: yNota, width: paso + 0.5, height: altoNota, fill: `rgb(${c.join(",")})` });
    });
    nuevo("text", { x: izq - 6, y: yNota + 10, "text-anchor": "end" }, "nota");

    // Marea
    const puntosM = horas.map((h) => `${x(partirFecha(h.hora_local).ms).toFixed(1)},${yM(h.marea_m ?? 0).toFixed(1)}`);
    nuevo("polygon", {
      points: `${izq},${yMarea + altoMarea} ${puntosM.join(" ")} ${ancho - der},${yMarea + altoMarea}`, fill: "#9fd3ea", opacity: 0.6,
    });
    nuevo("polyline", { points: puntosM.join(" "), fill: "none", stroke: "#2aa7d6", "stroke-width": 1.5 });
    nuevo("text", { x: izq - 6, y: yMarea + 10, "text-anchor": "end" }, "marea");
    nuevo("text", { x: izq - 6, y: yMarea + altoMarea, "text-anchor": "end" }, `${mMin.toFixed(1)} m`);
    nuevo("text", { x: izq - 6, y: yMarea + 22, "text-anchor": "end" }, `${mMax.toFixed(1)} m`);

    caja.appendChild(svg);
  }

  function pintarSpot(clave, dia) {
    const s = DATOS.spots[clave];
    pintarFicha(s);
    pintarTarjetas(clave, s);
    pintarTablaHoras(s);
    pintarGrafica(s);
    if (dia) {
      const objetivo = document.getElementById(`dia-${dia}`);
      if (objetivo) {
        const scroll = objetivo.closest(".tabla-scroll");
        scroll.scrollLeft = objetivo.offsetLeft - 150;
        scroll.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }

  // ---------- Navegación ----------

  function irA(destino, dia) {
    const hash = destino === "resumen" ? "#resumen" : `#${destino}${dia ? "/" + dia : ""}`;
    if (location.hash === hash) mostrar();
    else location.hash = hash;
  }

  function mostrar() {
    const [destino, dia] = location.hash.replace("#", "").split("/");
    const esSpot = destino && DATOS.spots[destino];
    estado.vista = esSpot ? "spot" : "resumen";
    estado.spot = esSpot ? destino : null;
    document.getElementById("vista-resumen").classList.toggle("oculto", esSpot);
    document.getElementById("vista-spot").classList.toggle("oculto", !esSpot);
    pintarPestanas();
    if (esSpot) pintarSpot(destino, dia);
    else pintarResumen();
    if (!dia) window.scrollTo(0, 0);
  }

  function prepararControles() {
    document.querySelectorAll("[data-paso]").forEach((b) => b.addEventListener("click", () => {
      estado.paso = Number(b.dataset.paso);
      document.querySelectorAll("[data-paso]").forEach((x) => x.classList.toggle("activo", x === b));
      pintarTablaHoras(DATOS.spots[estado.spot]);
    }));
    document.querySelectorAll("[data-unidad]").forEach((b) => b.addEventListener("click", () => {
      estado.unidad = b.dataset.unidad;
      document.querySelectorAll("[data-unidad]").forEach((x) => x.classList.toggle("activo", x === b));
      pintarTablaHoras(DATOS.spots[estado.spot]);
    }));
    document.getElementById("solo-luz").addEventListener("change", (e) => {
      estado.soloLuz = e.target.checked;
      pintarTablaHoras(DATOS.spots[estado.spot]);
    });
  }

  // ---------- Arranque ----------

  if (!DATOS || !DATOS.spots) {
    document.getElementById("vista-resumen").classList.add("oculto");
    document.getElementById("sin-datos").classList.remove("oculto");
    return;
  }
  pintarCabecera();
  pintarLeyenda();
  prepararControles();
  window.addEventListener("hashchange", mostrar);
  mostrar();
})();
