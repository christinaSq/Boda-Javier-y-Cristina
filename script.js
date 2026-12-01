/* =========================================================
   CONFIGURACIÓN — cambia aquí los datos de la boda
   ========================================================= */
const CONFIG = {
  // Fecha y hora de la boda (formato AAAA-MM-DDTHH:MM, hora de España)
  fechaBoda: "2027-09-18T17:30",

  // Fecha límite para confirmar asistencia
  fechaLimiteRSVP: "2027-07-31",

  // Lugar de celebración
  lugarNombre: "Dehesa la Torrecilla",
  lugarDireccion: "Trujillo, Cáceres",
  // Coordenadas de la finca (para el mapa)
  coordenadas: "39.4011754,-5.8658137",
  // Enlace de Google Maps para el botón "Cómo llegar"
  enlaceMaps: "https://www.google.com/maps/place/Dehesa+la+Torrecilla/@39.4011754,-5.8683886,17z/data=!3m1!4b1!4m6!3m5!1s0xd15a5000072cde5:0xf5c52bb834bab855!8m2!3d39.4011754!4d-5.8658137!16s%2Fg%2F11whfmd5nj?hl=es",

  // URL del Google Apps Script que guarda las respuestas en Google Sheets
  // (instrucciones en google-apps-script.gs). Si está vacío, el formulario
  // funciona en modo prueba y NO guarda nada.
  urlFormulario: "",

  // Máximo de acompañantes por invitado
  maxAcompanantes: 6,

  // Número de cuenta para el regalo
  iban: "ES00 0000 0000 0000 0000 0000",
};

/* ========================================================= */

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const weddingDate = new Date(CONFIG.fechaBoda);

/* ---------- Rellenar textos desde CONFIG ---------- */
function fillContent() {
  const pad = (n) => String(n).padStart(2, "0");
  const formats = {
    corta: `${pad(weddingDate.getDate())} · ${pad(weddingDate.getMonth() + 1)} · ${weddingDate.getFullYear()}`,
    larga: (() => {
      const s = weddingDate.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      return s.charAt(0).toUpperCase() + s.slice(1);
    })(),
    hora: weddingDate.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) + " h",
    limite: new Date(CONFIG.fechaLimiteRSVP + "T12:00").toLocaleDateString("es-ES", { day: "numeric", month: "long" }),
  };
  $$("[data-fecha]").forEach((el) => (el.textContent = formats[el.dataset.fecha] || ""));
  $$("[data-config]").forEach((el) => (el.textContent = CONFIG[el.dataset.config] || ""));

  $("#map").src = `https://www.google.com/maps?q=${CONFIG.coordenadas}&z=14&hl=es&output=embed`;
  $("#maps-link").href = CONFIG.enlaceMaps;

  // Sello giratorio
  const badge = $("#badge-text");
  badge.textContent = "JAVIER & CRISTINA · NOS CASAMOS · ";
  badge.setAttribute("textLength", "236");
  badge.setAttribute("lengthAdjust", "spacing");

  // Cinta en movimiento (dos copias para que el bucle sea continuo)
  const items = [
    ["script", "Javier & Cristina"],
    ["", formats.corta],
    ["", "¡Nos casamos!"],
    ["", CONFIG.lugarNombre],
  ];
  const group = items.map(([cls, txt]) => `<span class="${cls}">${txt}</span><span>✦</span>`).join("");
  $("#marquee").innerHTML = group.repeat(4);
}

/* ---------- Calendario del mes de la boda ---------- */
function buildCalendar() {
  const year = weddingDate.getFullYear();
  const month = weddingDate.getMonth();
  $("#cal-title").textContent = weddingDate.toLocaleDateString("es-ES", { month: "long" });
  $("#cal-year").textContent = year;

  const grid = $("#cal-grid");
  const days = ["L", "M", "X", "J", "V", "S", "D"];
  let html = days.map((d) => `<span class="wd">${d}</span>`).join("");
  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // lunes = 0
  const total = new Date(year, month + 1, 0).getDate();
  for (let i = 0; i < offset; i++) html += `<span class="d"></span>`;
  for (let d = 1; d <= total; d++) {
    const weekend = (offset + d - 1) % 7 >= 5 ? " we" : "";
    html += d === weddingDate.getDate()
      ? `<span class="d wedding"><svg><use href="#heart"/></svg><b>${d}</b></span>`
      : `<span class="d${weekend}">${d}</span>`;
  }
  // completar la última semana para que las líneas lleguen al final
  const cells = offset + total;
  for (let i = cells; i % 7 !== 0; i++) html += `<span class="d"></span>`;
  grid.innerHTML = html;
}

/* ---------- Añadir al calendario ---------- */
function setupAddToCalendar() {
  const start = weddingDate;
  const end = new Date(start.getTime() + 12 * 3600 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const title = "Boda de Javier y Cristina";
  const place = `${CONFIG.lugarNombre}, ${CONFIG.lugarDireccion}`;

  $("#gcal").href =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(title)}` +
    `&dates=${fmt(start)}/${fmt(end)}` +
    `&location=${encodeURIComponent(place)}` +
    `&details=${encodeURIComponent("¡Os esperamos!")}`;

  $("#ical").addEventListener("click", (e) => {
    e.preventDefault();
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Boda Javier y Cristina//ES",
      "BEGIN:VEVENT",
      `UID:boda-javier-cristina-${fmt(start)}`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${title}`,
      `LOCATION:${place.replace(/,/g, "\\,")}`,
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "boda-javier-cristina.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

/* ---------- Copiar número de cuenta ---------- */
function setupCopy() {
  const btn = $("#copy-iban");
  btn.addEventListener("click", async () => {
    const text = CONFIG.iban.replace(/\s/g, "");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    btn.textContent = "¡Copiado!";
    setTimeout(() => (btn.textContent = "Copiar"), 2000);
  });
}

/* ---------- Sobre de bienvenida ---------- */
function setupIntro() {
  const intro = $("#intro");
  const envelope = $("#envelope");
  envelope.addEventListener("click", () => {
    if (envelope.classList.contains("open")) return;
    // 1) se rompe el sello  2) se abre la solapa  3) sale la carta  4) se desvanece
    intro.classList.add("opening");
    envelope.classList.add("open");
    setTimeout(() => {
      window.scrollTo(0, 0);
      intro.classList.add("gone");
      document.body.classList.remove("locked");
    }, 2700);
    setTimeout(() => intro.remove(), 3900);
  });
}

/* ---------- Cuenta atrás ---------- */
function setupCountdown() {
  const els = {
    d: $("#cd-days"),
    h: $("#cd-hours"),
    m: $("#cd-mins"),
    s: $("#cd-secs"),
  };
  function tick() {
    const diff = weddingDate - new Date();
    if (diff <= 0) {
      $("#countdown").hidden = true;
      $("#countdown-done").hidden = false;
      clearInterval(timer);
      return;
    }
    const sec = Math.floor(diff / 1000);
    els.d.textContent = Math.floor(sec / 86400);
    els.h.textContent = String(Math.floor((sec % 86400) / 3600)).padStart(2, "0");
    els.m.textContent = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    els.s.textContent = String(sec % 60).padStart(2, "0");
  }
  const timer = setInterval(tick, 1000);
  tick();
}

/* ---------- Animaciones al hacer scroll ---------- */
function setupReveal() {
  if (!("IntersectionObserver" in window)) {
    $$(".reveal").forEach((el) => el.classList.add("visible"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("visible");
        io.unobserve(e.target);
      }
    }),
    { threshold: 0.15 }
  );
  $$(".reveal").forEach((el) => io.observe(el));
}

/* ---------- Formulario ---------- */
function setupForm() {
  const form = $("#rsvp-form");
  const attendingFields = $("#attending-fields");
  const companionsBox = $("#companions");
  const countEl = $("#comp-count");
  const minus = $("#comp-minus");
  const plus = $("#comp-plus");
  const status = $("#form-status");
  const submitBtn = $("#submit-btn");
  let count = 0;

  // Mostrar/ocultar campos según asistencia
  $$('input[name="asistencia"]').forEach((r) =>
    r.addEventListener("change", () => {
      attendingFields.hidden = r.value !== "Sí";
      r.closest(".field").classList.remove("invalid");
    })
  );
  $("#nombre").addEventListener("input", (e) => e.target.closest(".field").classList.remove("invalid"));

  // Alergias: si responde "Sí", pedimos cuál
  const alergiasField = $("#alergias-field");
  $$('input[name="tieneAlergias"]').forEach((r) =>
    r.addEventListener("change", () => {
      alergiasField.hidden = r.value !== "Sí";
      r.closest(".field").classList.remove("invalid");
      if (r.value === "Sí") $("#alergias").focus();
    })
  );
  $("#alergias").addEventListener("input", () => alergiasField.classList.remove("invalid"));

  function companionTemplate(i) {
    const div = document.createElement("div");
    div.className = "companion";
    div.innerHTML = `
      <p class="companion-title">Acompañante ${i}</p>
      <div class="comp-row">
        <div class="field">
          <label for="comp-nombre-${i}">Nombre y apellidos *</label>
          <input type="text" id="comp-nombre-${i}" data-comp="nombre" />
          <span class="error">Escribe su nombre, por favor</span>
        </div>
        <div class="field">
          <label for="comp-tipo-${i}">Edad</label>
          <select id="comp-tipo-${i}" data-comp="tipo">
            <option>Adulto</option>
            <option>Niño/a</option>
            <option>Bebé</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label for="comp-alergias-${i}">Alergias o intolerancias</label>
        <input type="text" id="comp-alergias-${i}" data-comp="alergias" placeholder="Déjalo vacío si no tiene ninguna" />
      </div>`;
    div.querySelector('[data-comp="nombre"]').addEventListener("input", (e) =>
      e.target.closest(".field").classList.remove("invalid")
    );
    return div;
  }

  function setCount(n) {
    count = Math.max(0, Math.min(CONFIG.maxAcompanantes, n));
    countEl.textContent = count;
    minus.disabled = count === 0;
    plus.disabled = count === CONFIG.maxAcompanantes;
    while (companionsBox.children.length < count) {
      companionsBox.appendChild(companionTemplate(companionsBox.children.length + 1));
    }
    while (companionsBox.children.length > count) {
      companionsBox.lastElementChild.remove();
    }
  }
  minus.addEventListener("click", () => setCount(count - 1));
  plus.addEventListener("click", () => setCount(count + 1));
  setCount(0);

  function validate() {
    let ok = true;
    const nombre = $("#nombre");
    if (!nombre.value.trim()) {
      nombre.closest(".field").classList.add("invalid");
      ok = false;
    }
    const asis = $('input[name="asistencia"]:checked');
    if (!asis) {
      $('input[name="asistencia"]').closest(".field").classList.add("invalid");
      ok = false;
    }
    const tiene = $('input[name="tieneAlergias"]:checked');
    if (!tiene) {
      $('input[name="tieneAlergias"]').closest(".field").classList.add("invalid");
      ok = false;
    } else if (tiene.value === "Sí" && !$("#alergias").value.trim()) {
      alergiasField.classList.add("invalid");
      ok = false;
    }
    if (asis && asis.value === "Sí") {
      $$('[data-comp="nombre"]', companionsBox).forEach((inp) => {
        if (!inp.value.trim()) {
          inp.closest(".field").classList.add("invalid");
          ok = false;
        }
      });
    }
    if (!ok) {
      const first = $(".field.invalid");
      first && first.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    return ok;
  }

  function collect() {
    const asiste = $('input[name="asistencia"]:checked').value === "Sí";
    const companions = asiste
      ? $$(".companion", companionsBox).map((c) => ({
          nombre: $('[data-comp="nombre"]', c).value.trim(),
          tipo: $('[data-comp="tipo"]', c).value,
          alergias: $('[data-comp="alergias"]', c).value.trim(),
        }))
      : [];
    const bus = $('input[name="bus"]:checked');
    return {
      nombre: $("#nombre").value.trim(),
      telefono: $("#telefono").value.trim(),
      asistencia: asiste ? "Sí" : "No",
      alergias: $('input[name="tieneAlergias"]:checked').value === "Sí" ? $("#alergias").value.trim() : "No",
      numAcompanantes: companions.length,
      acompanantes: companions,
      totalPersonas: asiste ? 1 + companions.length : 0,
      autobus: asiste && bus ? bus.value : "",
      mensaje: $("#mensaje").value.trim(),
    };
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "";
    status.classList.remove("err");
    if (!validate()) return;

    const data = collect();
    submitBtn.disabled = true;
    submitBtn.textContent = "Enviando…";

    try {
      if (CONFIG.urlFormulario) {
        await fetch(CONFIG.urlFormulario, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(data),
        });
      } else {
        console.warn("[RSVP] Modo prueba: falta CONFIG.urlFormulario, la respuesta no se ha guardado.", data);
      }
      showThanks(data);
    } catch (err) {
      console.error(err);
      status.textContent = "No se ha podido enviar. Revisa tu conexión e inténtalo de nuevo.";
      status.classList.add("err");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Enviar respuesta";
    }
  });

  function showThanks(data) {
    const nombre = data.nombre.split(" ")[0];
    $("#thanks-text").textContent =
      data.asistencia === "Sí"
        ? `¡Qué ilusión, ${nombre}! Hemos recibido tu confirmación${data.numAcompanantes ? ` para ${data.totalPersonas} personas` : ""}. Nos vemos muy pronto.`
        : `Gracias por avisarnos, ${nombre}. Te echaremos de menos y brindaremos por ti.`;
    if (!CONFIG.urlFormulario) {
      $("#thanks-text").textContent += " (Modo prueba: esta respuesta no se ha guardado.)";
    }
    form.hidden = true;
    $("#thanks").hidden = false;
  }

  $("#another").addEventListener("click", () => {
    form.reset();
    setCount(0);
    attendingFields.hidden = true;
    alergiasField.hidden = true;
    $("#thanks").hidden = true;
    form.hidden = false;
  });
}

/* ---------- Inicio ---------- */
fillContent();
buildCalendar();
setupAddToCalendar();
setupCopy();
setupIntro();
setupCountdown();
setupReveal();
setupForm();
