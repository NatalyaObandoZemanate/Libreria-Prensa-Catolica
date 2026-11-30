/* =========================================================
   LIBRERÍA PRENSA CATÓLICA — script.js
   Requiere datos.js cargado ANTES (catálogo y configuración).

   Contenido:
   1. Utilidades
   2. Estructura compartida (menú, carrito, login, accesibilidad, pie)
   3. Accesibilidad
   4. Carrusel
   5. Carrito
   6. Catálogo, filtros y búsqueda
   7. Detalle de producto
   8. Cuentas (registro / inicio de sesión)
   9. Pago con PSE (checkout)
   10. Formulario de ayuda
   11. Arranque
========================================================= */
(function () {
"use strict";

/* ---------- 1. UTILIDADES ---------- */

const $  = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const dinero = n => "$" + Number(n).toLocaleString("es-CO");

// minúsculas y sin tildes, para comparar textos
const norm = s => String(s == null ? "" : s).toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

const Almacen = {
    leer(clave, defecto) {
        try { const v = localStorage.getItem(clave); return v ? JSON.parse(v) : defecto; }
        catch (e) { return defecto; }
    },
    guardar(clave, valor) {
        try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {}
    }
};

const productoPorId = id => PRODUCTOS.find(p => p.id === id);

/* Aviso flotante (lo leen los lectores de pantalla) */
function aviso(texto, tipo) {
    const caja = $("#avisos");
    if (!caja) return;
    const el = document.createElement("div");
    el.className = "aviso" + (tipo ? " aviso-" + tipo : "");
    el.textContent = texto;
    caja.appendChild(el);
    setTimeout(() => el.remove(), 3500);
}

/* Mantiene el foco dentro de un panel mientras está abierto */
function atraparFoco(panel, e) {
    if (e.key !== "Tab") return;
    const foc = $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', panel)
        .filter(el => el.offsetParent !== null);
    if (!foc.length) return;
    const primero = foc[0], ultimo = foc[foc.length - 1];
    if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}

/* ---------- Validación de formularios (reutilizable) ---------- */

function campoHTML(o) {
    const tipo = o.tipo || "text";
    const req = o.req === false ? "" : " required";
    const comun = ` id="${o.id}" name="${o.id}"${req} aria-describedby="${o.id}-err"` +
        (o.auto ? ` autocomplete="${o.auto}"` : "") + (o.extra ? " " + o.extra : "");
    let control;
    if (tipo === "select") {
        control = `<select${comun}>${o.opciones.map(v =>
            `<option value="${esc(v[0])}">${esc(v[1])}</option>`).join("")}</select>`;
    } else if (tipo === "textarea") {
        control = `<textarea${comun} rows="${o.filas || 4}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}></textarea>`;
    } else if (tipo === "clave") {
        control = `<div class="campo-clave-w"><input type="password"${comun}>` +
            `<button type="button" class="ver-clave" data-ver="${o.id}" aria-label="Mostrar contraseña" aria-pressed="false">` +
            `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div>`;
    } else {
        control = `<input type="${tipo}"${comun}${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}>`;
    }
    return `<div class="campo"><label for="${o.id}">${o.label}${o.req === false ? "" : "*"}</label>${control}` +
        `<span class="campo-error" id="${o.id}-err" aria-live="polite"></span></div>`;
}

/* reglas = { idCampo: valor => "mensaje de error" | "" } */
function validar(form, reglas) {
    let primero = null;
    Object.keys(reglas).forEach(id => {
        const el = form.querySelector("#" + id);
        if (!el) return;
        const msg = reglas[id](el.value.trim(), el) || "";
        const err = form.querySelector("#" + id + "-err");
        if (err) err.textContent = msg;
        el.setAttribute("aria-invalid", msg ? "true" : "false");
        if (msg && !primero) primero = el;
    });
    if (primero) primero.focus();
    return !primero;
}

const R = {
    requerido: m => v => v ? "" : (m || "Este campo es obligatorio."),
    minimo: (n, m) => v => v.length >= n ? "" : (m || `Escribe al menos ${n} caracteres.`),
    correo: v => !v ? "Escribe tu correo." : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Escribe un correo válido, por ejemplo nombre@correo.com."),
    celular: v => !v ? "Escribe tu celular." : (/^3\d{9}$/.test(v.replace(/[\s-]/g, "")) ? "" : "Debe tener 10 dígitos y empezar por 3, ej: 3001234567."),
    documento: v => !v ? "Escribe tu número de documento." : (/^\d{5,12}$/.test(v) ? "" : "Solo números, entre 5 y 12 dígitos."),
    marcado: m => (v, el) => el.checked ? "" : m
};

document.addEventListener("click", e => {
    const b = e.target.closest("[data-ver]");
    if (!b) return;
    const campo = document.getElementById(b.dataset.ver);
    if (!campo) return;
    const ver = campo.type === "password";
    campo.type = ver ? "text" : "password";
    b.setAttribute("aria-pressed", ver);
    b.setAttribute("aria-label", ver ? "Ocultar contraseña" : "Mostrar contraseña");
});

/* ---------- 2. ESTRUCTURA COMPARTIDA ---------- */

function pieContactoHTML() {
    const t = [];
    if (CONFIG.direccion) t.push("📍 " + esc(CONFIG.direccion));
    if (CONFIG.telefono) t.push("☎️ " + esc(CONFIG.telefono));
    if (CONFIG.correo) t.push("✉️ " + esc(CONFIG.correo));
    return "Librería Prensa Católica – Religiosas de la Comunicación Social<br>" +
        (t.length ? t.join(" | ") : "📍 Dirección | ☎️ Teléfono | ✉️ Email | 🌐 Sitio web (si tienes)");
}

function redFooter(url, nombre, icono) {
    const href = url || "#";
    const extra = url ? ' target="_blank" rel="noopener noreferrer"' : ' aria-disabled="true"';
    return `<a class="footer-red" href="${esc(href)}"${extra} aria-label="${nombre}">${icono}</a>`;
}

function waLink() {
    return CONFIG.whatsapp ? "https://wa.me/" + CONFIG.whatsapp.replace(/\D/g, "") : "";
}

function montarEstructura() {
    const b = document.body;
    const pagina = b.dataset.pagina || "";
    const actual = n => (pagina === n ? ' aria-current="page"' : "");

    const filtros = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
        <filter id="f-protanopia"><feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"/></filter>
        <filter id="f-deuteranopia"><feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"/></filter>
        <filter id="f-tritanopia"><feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"/></filter></svg>`;

    const cabecera = `
    <a class="saltar" href="#contenido">Saltar al contenido</a>
    <header class="navbar">
        <nav class="menu-izquierdo" aria-label="Principal">
            <a href="index.html" class="menu-link"${actual("inicio")}>HOME</a>
            <a href="productos.html" class="menu-link"${actual("productos")}>PRODUCTOS</a>
        </nav>
        <div class="logo"><a href="index.html" aria-label="Librería Prensa Católica, ir al inicio">
            <img src="imagenes/logo.png" alt="Librería Prensa Católica"></a></div>
        <div class="acciones">
            <a class="icono" href="busqueda.html" aria-label="Buscar productos"><img src="imagenes/Icbusqueda.png" alt=""></a>
            <button class="icono" id="btnCuenta" type="button" aria-label="Mi cuenta" aria-haspopup="dialog" aria-expanded="false"><img src="imagenes/IcPerfil.png" alt=""></button>
            <button class="icono boton-carrito-menu" id="btnCarrito" type="button" aria-label="Abrir carrito" aria-haspopup="dialog" aria-expanded="false">
                <img src="imagenes/ICarrito.png" alt=""><span class="contador-carrito" id="contadorCarrito" aria-hidden="true">0</span></button>
        </div>
    </header>`;

    const ayuda = `
    <section class="ayuda" id="ayuda" aria-labelledby="ayudaTitulo">
        <div class="ayuda-caja">
            <div class="ayuda-texto">
                <h2 id="ayudaTitulo">¿NECESITAS AYUDA O INFORMACIÓN?</h2>
                <p>Escríbenos y te responderemos lo antes posible: precios, disponibilidad, envíos, pedidos o cualquier duda sobre nuestros productos.</p>
                ${waLink() ? `<a class="ayuda-wa" href="${esc(waLink())}?text=${encodeURIComponent("Hola, quisiera información sobre...")}" target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a>` : ""}
            </div>
            <form class="ayuda-form" id="formAyuda" novalidate>
                ${campoHTML({ id: "ayNombre", label: "Nombre", auto: "name" })}
                ${campoHTML({ id: "ayCorreo", label: "Correo electrónico", tipo: "email", auto: "email" })}
                ${campoHTML({ id: "ayTel", label: "Celular (opcional)", tipo: "tel", req: false, auto: "tel" })}
                ${campoHTML({ id: "ayAsunto", label: "¿Sobre qué quieres saber?", tipo: "select", opciones: [
                    ["", "Selecciona una opción"], ["Información de un producto", "Información de un producto"],
                    ["Disponibilidad y precios", "Disponibilidad y precios"], ["Estado de mi pedido", "Estado de mi pedido"],
                    ["Problemas con el pago", "Problemas con el pago"], ["Otro", "Otro"]] })}
                ${campoHTML({ id: "ayMensaje", label: "Mensaje", tipo: "textarea", extra: 'maxlength="600"' })}
                <p class="contador-mensaje" id="ayContador" aria-hidden="true">0 / 600</p>
                <label class="campo-check"><input type="checkbox" id="ayAcepto" required aria-describedby="ayAcepto-err">
                    <span>Autorizo el tratamiento de mis datos personales para responder esta solicitud (Ley 1581 de 2012).</span></label>
                <span class="campo-error" id="ayAcepto-err" aria-live="polite"></span>
                <button type="submit" class="boton-principal">ENVIAR MENSAJE</button>
                <p class="form-estado" id="ayEstado" role="status" aria-live="polite"></p>
            </form>
        </div>
    </section>`;

    const pie = `
    <footer class="footer-sitio">
        <div class="footer-contacto">${pieContactoHTML()}</div>
        <div class="footer-redes">
            ${redFooter(CONFIG.facebook, "Facebook", "f")}
            ${redFooter(CONFIG.instagram, "Instagram", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>')}
            ${redFooter(waLink(), "WhatsApp", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z"/><path d="M9 8.5c.4 2.3 2.2 4.1 4.5 4.6l1.2-1 2 1c-.3 1.6-1.5 2.4-3 2.1-3.6-.8-6.1-3.3-6.8-6.7-.3-1.4.6-2.5 2-2.8l1.1 2Z"/></svg>')}
        </div>
    </footer>
    <div class="pie-inferior"><p>© ${new Date().getFullYear()} Librería Prensa Católica. Todos los derechos reservados.</p></div>`;

    const carrito = `
    <div class="fondo-carrito" id="fondoCarrito"></div>
    <aside class="drawer-carrito" id="drawerCarrito" role="dialog" aria-modal="true" aria-labelledby="tituloCarrito" aria-hidden="true">
        <button class="drawer-cerrar" id="cerrarCarrito" type="button" aria-label="Cerrar carrito">×</button>
        <h2 class="drawer-titulo" id="tituloCarrito">Carrito</h2>
        <div class="drawer-lista" id="listaCarrito"></div>
        <div class="drawer-pie" id="pieCarrito">
            <div class="drawer-total"><span>Total</span><span id="totalCarrito">$0</span></div>
            <a href="checkout.html" class="drawer-pagar">PAGAR</a>
            <button type="button" class="drawer-vaciar" id="btnVaciar">Vaciar carrito</button>
        </div>
    </aside>`;

    const login = `<div id="panelLogin" class="panel-login" role="dialog" aria-modal="false" aria-label="Mi cuenta"></div>`;

    const acc = `
    <button class="accesibilidad" id="btnAcc" type="button" aria-label="Abrir opciones de accesibilidad" aria-expanded="false" aria-controls="panelAccesibilidad">
        <img src="imagenes/botonAccesibilidad.png" alt=""></button>
    <div id="panelAccesibilidad" class="panel-accesibilidad" role="dialog" aria-labelledby="accTitulo">
        <button id="cerrarAccesibilidad" type="button" aria-label="Cerrar opciones de accesibilidad">×</button>
        <h3 id="accTitulo">OPCIONES DE ACCESIBILIDAD</h3>
        <button type="button" class="opcion-accesibilidad" data-acc="texto"><span class="icono-accesibilidad" aria-hidden="true">Aᵃ</span><span class="acc-etiqueta">Tamaño de texto</span></button>
        <button type="button" class="opcion-accesibilidad" data-acc="contraste"><span class="icono-accesibilidad" aria-hidden="true">◐</span><span class="acc-etiqueta">Contraste</span></button>
        <button type="button" class="opcion-accesibilidad" data-acc="daltonismo"><span class="icono-accesibilidad" aria-hidden="true">👁</span><span class="acc-etiqueta">Daltonismo</span></button>
        <button type="button" class="opcion-accesibilidad" data-acc="lector"><span class="icono-accesibilidad" aria-hidden="true">♧</span><span class="acc-etiqueta">Lector de pantalla</span></button>
        <button type="button" class="opcion-accesibilidad" data-acc="oscuro"><span class="icono-accesibilidad" aria-hidden="true">☾</span><span class="acc-etiqueta">Modo oscuro</span></button>
        <button type="button" class="opcion-accesibilidad" data-acc="enlaces"><span class="icono-accesibilidad" aria-hidden="true">⎁</span><span class="acc-etiqueta">Resaltar enlaces</span></button>
        <button type="button" class="opcion-accesibilidad acc-reset" data-acc="reset"><span class="icono-accesibilidad" aria-hidden="true">↺</span><span class="acc-etiqueta">Restablecer todo</span></button>
    </div>
    <div id="avisos" class="avisos" role="status" aria-live="polite"></div>`;

    b.insertAdjacentHTML("afterbegin", filtros + cabecera);

    let main = $("main");
    if (!main) { main = document.createElement("main"); b.appendChild(main); }
    main.id = "contenido";
    main.setAttribute("tabindex", "-1");

    if (!b.hasAttribute("data-sin-ayuda")) main.insertAdjacentHTML("afterend", ayuda);
    b.insertAdjacentHTML("beforeend", pie + carrito + login + acc);
}

/* ---------- 3. ACCESIBILIDAD ---------- */

const Acc = (function () {
    const CLAVE = "accesibilidad";
    const ZOOM = [1, 1.15, 1.3, 1.5];
    const DALTON = ["", "protanopia", "deuteranopia", "tritanopia"];
    const NOMBRES_D = ["", "Protanopia", "Deuteranopia", "Tritanopia"];
    const html = document.documentElement;

    const estado = Object.assign(
        { texto: 0, contraste: false, daltonismo: 0, lector: false, oscuro: false, enlaces: false },
        Almacen.leer(CLAVE, {}));
    estado.lector = false; // el lector siempre arranca apagado (no hablar sin avisar)

    function marcar(nombre, activo, texto) {
        const b = $(`[data-acc="${nombre}"]`);
        if (!b) return;
        b.classList.toggle("activo", !!activo);
        b.setAttribute("aria-pressed", String(!!activo));
        if (texto) $(".acc-etiqueta", b).textContent = texto;
    }

    function aplicar() {
        html.style.zoom = ZOOM[estado.texto] === 1 ? "" : ZOOM[estado.texto];
        marcar("texto", estado.texto > 0, "Tamaño de texto: " + Math.round(ZOOM[estado.texto] * 100) + "%");

        html.classList.toggle("acc-contraste", estado.contraste);
        marcar("contraste", estado.contraste);

        html.classList.toggle("acc-oscuro", estado.oscuro);
        marcar("oscuro", estado.oscuro);

        html.classList.toggle("acc-enlaces", estado.enlaces);
        marcar("enlaces", estado.enlaces);

        // Los filtros se aplican a cada bloque de <body> (no a <html>) para no romper los elementos fijos
        const f = [];
        if (estado.oscuro) f.push("invert(1) hue-rotate(180deg)");
        if (estado.daltonismo > 0) f.push("url(#f-" + DALTON[estado.daltonismo] + ")");
        html.style.setProperty("--acc-filtro", f.length ? f.join(" ") : "none");
        marcar("daltonismo", estado.daltonismo > 0,
            estado.daltonismo > 0 ? "Daltonismo: " + NOMBRES_D[estado.daltonismo] : "Daltonismo");

        marcar("lector", estado.lector, estado.lector ? "Lector de pantalla: activo" : "Lector de pantalla");
        if (!estado.lector) detener();
    }

    function guardar() {
        const { lector, ...resto } = estado;
        Almacen.guardar(CLAVE, resto);
        aplicar();
    }

    /* --- lector de pantalla (voz del navegador) --- */
    let ultimo = null, temporizador = null;

    function detener() {
        if ("speechSynthesis" in window) speechSynthesis.cancel();
        $$(".acc-leyendo").forEach(e => e.classList.remove("acc-leyendo"));
        ultimo = null;
    }

    function hablar(texto, el) {
        if (!("speechSynthesis" in window) || !texto) return;
        speechSynthesis.cancel();
        $$(".acc-leyendo").forEach(e => e.classList.remove("acc-leyendo"));
        if (el) el.classList.add("acc-leyendo");
        const v = new SpeechSynthesisUtterance(texto.replace(/\s+/g, " ").trim().slice(0, 300));
        v.lang = "es-CO";
        const voces = speechSynthesis.getVoices().filter(x => x.lang && x.lang.toLowerCase().startsWith("es"));
        if (voces.length) v.voice = voces.find(x => /CO|MX|419|US/i.test(x.lang)) || voces[0];
        v.onend = () => el && el.classList.remove("acc-leyendo");
        speechSynthesis.speak(v);
    }

    function textoDe(el) {
        if (el.matches("input,select,textarea")) {
            const et = el.labels && el.labels[0] ? el.labels[0].innerText : (el.getAttribute("aria-label") || el.placeholder || "");
            return et.replace("*", "") + (el.type === "password" ? "" : (el.value ? ": " + el.value : ""));
        }
        return el.getAttribute("aria-label") || el.alt || el.title || el.innerText;
    }

    function leer(e) {
        if (!estado.lector) return;
        const el = e.target.closest && e.target.closest("h1,h2,h3,h4,h5,h6,p,a,button,li,label,img,input,select,textarea,summary");
        if (!el || el === ultimo) return;
        clearTimeout(temporizador);
        temporizador = setTimeout(() => { ultimo = el; hablar(textoDe(el), el); }, 350);
    }

    document.addEventListener("mouseover", leer);
    document.addEventListener("focusin", leer);

    /* --- panel --- */
    let focoPrevio = null;

    function abrir() {
        cerrarCuenta();
        const p = $("#panelAccesibilidad");
        focoPrevio = document.activeElement;
        p.classList.add("mostrar");
        $("#btnAcc").setAttribute("aria-expanded", "true");
        $("#cerrarAccesibilidad").focus();
    }
    function cerrar(devolverFoco) {
        const p = $("#panelAccesibilidad");
        if (!p.classList.contains("mostrar")) return;
        p.classList.remove("mostrar");
        $("#btnAcc").setAttribute("aria-expanded", "false");
        if (devolverFoco !== false && focoPrevio) focoPrevio.focus();
    }

    function accion(nombre) {
        switch (nombre) {
            case "texto": estado.texto = (estado.texto + 1) % ZOOM.length; break;
            case "contraste": estado.contraste = !estado.contraste; if (estado.contraste) estado.oscuro = false; break;
            case "oscuro": estado.oscuro = !estado.oscuro; if (estado.oscuro) estado.contraste = false; break;
            case "daltonismo": estado.daltonismo = (estado.daltonismo + 1) % DALTON.length; break;
            case "enlaces": estado.enlaces = !estado.enlaces; break;
            case "lector": estado.lector = !estado.lector; break;
            case "reset":
                Object.assign(estado, { texto: 0, contraste: false, daltonismo: 0, lector: false, oscuro: false, enlaces: false });
                break;
        }
        guardar();
        if (nombre === "lector" && estado.lector) hablar("Lector de pantalla activado. Pasa el cursor o usa el tabulador para escuchar cada elemento.");
        if (nombre === "reset") aviso("Opciones de accesibilidad restablecidas");
    }

    function iniciar() {
        $("#btnAcc").addEventListener("click", () => $("#panelAccesibilidad").classList.contains("mostrar") ? cerrar() : abrir());
        $("#cerrarAccesibilidad").addEventListener("click", () => cerrar());
        $("#panelAccesibilidad").addEventListener("click", e => {
            const b = e.target.closest("[data-acc]");
            if (b) accion(b.dataset.acc);
        });
        $("#panelAccesibilidad").addEventListener("keydown", e => atraparFoco($("#panelAccesibilidad"), e));
        document.addEventListener("keydown", e => {
            if (e.key === "Escape") { cerrar(); detener(); }
        });
        if (window.speechSynthesis) speechSynthesis.getVoices();
        aplicar();
    }

    return { iniciar, cerrar };
})();

function cerrarAccesibilidadPanel() { Acc.cerrar(false); }

/* ---------- 4. CARRUSEL ---------- */

function iniciarCarrusel() {
    const img = $("#imagenCarrusel");
    const cont = $("#indicadores");
    if (!img || !cont || !BANNERS.length) return;

    let actual = 0, pausado = false, timer = null;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tarjeta = $(".carrusel");

    cont.innerHTML = BANNERS.map((b, i) =>
        `<button type="button" class="indicador" data-i="${i}" aria-label="Ir a la imagen ${i + 1} de ${BANNERS.length}"></button>`).join("") +
        `<button type="button" class="carrusel-pausa" id="btnPausa" aria-label="Pausar carrusel">❚❚</button>`;

    function mostrar(i) {
        actual = (i + BANNERS.length) % BANNERS.length;
        img.style.opacity = "0";
        setTimeout(() => {
            img.src = BANNERS[actual].src;
            img.alt = BANNERS[actual].alt;
            img.style.opacity = "1";
        }, 200);
        $$(".indicador", cont).forEach((b, k) => {
            b.classList.toggle("activo", k === actual);
            b.setAttribute("aria-current", k === actual ? "true" : "false");
        });
    }

    function programar() {
        clearInterval(timer);
        if (!pausado && !reducir) timer = setInterval(() => mostrar(actual + 1), 6000);
    }

    function pausar(v) {
        pausado = v;
        const b = $("#btnPausa");
        b.textContent = v ? "▶" : "❚❚";
        b.setAttribute("aria-label", v ? "Reanudar carrusel" : "Pausar carrusel");
        programar();
    }

    $(".flecha.izquierda").addEventListener("click", () => { mostrar(actual - 1); programar(); });
    $(".flecha.derecha").addEventListener("click", () => { mostrar(actual + 1); programar(); });
    cont.addEventListener("click", e => {
        const b = e.target.closest("[data-i]");
        if (b) { mostrar(+b.dataset.i); programar(); }
    });
    $("#btnPausa").addEventListener("click", () => pausar(!pausado));
    if (tarjeta) {
        tarjeta.addEventListener("mouseenter", () => clearInterval(timer));
        tarjeta.addEventListener("mouseleave", programar);
        tarjeta.addEventListener("focusin", () => clearInterval(timer));
        tarjeta.addEventListener("focusout", programar);
    }

    mostrar(0);
    if (reducir) pausar(true); else programar();
}

/* ---------- 5. CARRITO ---------- */

function limpiarCarrito(lista) {
    const salida = [];
    if (!Array.isArray(lista)) return salida;
    lista.forEach(i => {
        const p = i && productoPorId(i.id);
        if (!p || p.stock < 1) return;
        salida.push({ id: p.id, cantidad: Math.max(1, Math.min(p.stock, parseInt(i.cantidad, 10) || 1)) });
    });
    return salida;
}

let carrito = limpiarCarrito(Almacen.leer("carrito", []));
let focoCarrito = null;

function totales() {
    let unidades = 0, subtotal = 0;
    carrito.forEach(i => { const p = productoPorId(i.id); unidades += i.cantidad; subtotal += p.precio * i.cantidad; });
    const envio = unidades ? CONFIG.costoEnvio : 0;
    return { unidades, subtotal, envio, total: subtotal + envio };
}

function guardarCarrito() {
    Almacen.guardar("carrito", carrito);
    dibujarCarrito();
    document.dispatchEvent(new CustomEvent("carrito:cambio"));
}

function agregarAlCarrito(id, cantidad) {
    const p = productoPorId(id);
    if (!p) return;
    cantidad = Math.max(1, parseInt(cantidad, 10) || 1);
    const item = carrito.find(i => i.id === id);
    const antes = item ? item.cantidad : 0;
    const despues = Math.min(p.stock, antes + cantidad);

    if (despues === antes) {
        aviso(`Ya tienes en el carrito todas las unidades disponibles de «${p.nombre}».`, "error");
        return;
    }
    if (item) item.cantidad = despues; else carrito.push({ id: id, cantidad: despues });
    guardarCarrito();
    aviso(despues < antes + cantidad
        ? `Solo hay ${p.stock} unidades de «${p.nombre}». Se agregaron las disponibles.`
        : `«${p.nombre}» se agregó al carrito.`);
    abrirCarrito();
}

function cambiarCantidad(id, cambio) {
    const item = carrito.find(i => i.id === id);
    if (!item) return;
    const p = productoPorId(id);
    const nueva = item.cantidad + cambio;
    if (nueva < 1) { quitarDelCarrito(id); return; }
    if (nueva > p.stock) { aviso(`Solo hay ${p.stock} unidades de «${p.nombre}».`, "error"); return; }
    item.cantidad = nueva;
    guardarCarrito();
}

function quitarDelCarrito(id) {
    carrito = carrito.filter(i => i.id !== id);
    guardarCarrito();
}

function vaciarCarrito() {
    carrito = [];
    guardarCarrito();
}

function dibujarCarrito() {
    const lista = $("#listaCarrito");
    if (!lista) return;
    const t = totales();

    if (!carrito.length) {
        lista.innerHTML = `<div class="drawer-vacio"><div class="bolsa" aria-hidden="true">🛍</div>
            <strong>Tu carrito está vacío</strong><p>Los artículos que elijas se mostrarán aquí.</p>
            <a class="enlace-simple" href="productos.html">Ver productos</a></div>`;
        $("#pieCarrito").style.display = "none";
    } else {
        $("#pieCarrito").style.display = "block";
        lista.innerHTML = carrito.map(i => {
            const p = productoPorId(i.id);
            return `<div class="drawer-item">
                <img src="${esc(p.imagen)}" alt="${esc(p.nombre)}">
                <div>
                    <div class="drawer-nombre">${esc(p.nombre)}</div>
                    <div class="drawer-precio">${dinero(p.precio)}</div>
                    <div class="drawer-cantidad" role="group" aria-label="Cantidad de ${esc(p.nombre)}">
                        <button type="button" data-accion="menos" data-id="${esc(p.id)}" aria-label="Quitar una unidad">−</button>
                        <span aria-live="polite">${i.cantidad}</span>
                        <button type="button" data-accion="mas" data-id="${esc(p.id)}" aria-label="Agregar una unidad">+</button>
                    </div>
                </div>
                <button type="button" class="drawer-quitar" data-accion="quitar" data-id="${esc(p.id)}" aria-label="Eliminar ${esc(p.nombre)} del carrito">×</button>
            </div>`;
        }).join("");
    }

    $("#totalCarrito").textContent = dinero(t.total);
    const c = $("#contadorCarrito");
    c.textContent = t.unidades;
    c.classList.toggle("visible", t.unidades > 0);
    $("#btnCarrito").setAttribute("aria-label", t.unidades
        ? `Abrir carrito, ${t.unidades} ${t.unidades === 1 ? "artículo" : "artículos"}` : "Abrir carrito, vacío");
}

function abrirCarrito() {
    cerrarCuenta();
    cerrarAccesibilidadPanel();
    const d = $("#drawerCarrito");
    if (d.classList.contains("mostrar")) return;
    focoCarrito = document.activeElement;
    d.classList.add("mostrar");
    d.setAttribute("aria-hidden", "false");
    $("#fondoCarrito").classList.add("mostrar");
    $("#btnCarrito").setAttribute("aria-expanded", "true");
    $("#cerrarCarrito").focus();
}

function cerrarCarrito() {
    const d = $("#drawerCarrito");
    if (!d.classList.contains("mostrar")) return;
    d.classList.remove("mostrar");
    d.setAttribute("aria-hidden", "true");
    $("#fondoCarrito").classList.remove("mostrar");
    $("#btnCarrito").setAttribute("aria-expanded", "false");
    if (focoCarrito && document.contains(focoCarrito)) focoCarrito.focus();
}

function iniciarCarrito() {
    $("#btnCarrito").addEventListener("click", abrirCarrito);
    $("#cerrarCarrito").addEventListener("click", cerrarCarrito);
    $("#fondoCarrito").addEventListener("click", cerrarCarrito);
    $("#btnVaciar").addEventListener("click", () => { vaciarCarrito(); aviso("Carrito vaciado"); });
    $("#drawerCarrito").addEventListener("keydown", e => atraparFoco($("#drawerCarrito"), e));
    $("#drawerCarrito").addEventListener("click", e => {
        const b = e.target.closest("[data-accion]");
        if (!b) return;
        const id = b.dataset.id;
        if (b.dataset.accion === "mas") cambiarCantidad(id, 1);
        if (b.dataset.accion === "menos") cambiarCantidad(id, -1);
        if (b.dataset.accion === "quitar") quitarDelCarrito(id);
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") cerrarCarrito(); });
    // si el carrito cambia en otra pestaña
    window.addEventListener("storage", e => {
        if (e.key === "carrito") { carrito = limpiarCarrito(Almacen.leer("carrito", [])); dibujarCarrito(); document.dispatchEvent(new CustomEvent("carrito:cambio")); }
    });
    // botones "Agregar" de las tarjetas de producto
    document.addEventListener("click", e => {
        const b = e.target.closest("[data-agregar]");
        if (b) agregarAlCarrito(b.dataset.agregar, 1);
    });
    dibujarCarrito();
}

/* ---------- 6. CATÁLOGO, FILTROS Y BÚSQUEDA ---------- */

const stem = t => (t.length > 3 && t.endsWith("s")) ? t.slice(0, -1) : t;
const tokens = q => norm(q).split(/\s+/).filter(Boolean).map(stem);

// texto donde se busca (nombre + categoría + etiquetas + descripción)
PRODUCTOS.forEach(p => {
    p._n = norm(p.nombre);
    p._h = norm([p.nombre, p.categoria, (p.etiquetas || []).join(" "), p.descripcion].join(" "));
});

const CATEGORIAS = Array.from(new Set(PRODUCTOS.map(p => p.categoria)));
const PRECIO_TOPE = Math.ceil(Math.max.apply(null, PRODUCTOS.map(p => p.precio)) / 5000) * 5000;

function puntuar(p, toks) {
    let s = 0;
    for (const t of toks) {
        if (!p._h.includes(t)) return 0;
        s += p._n.includes(t) ? 4 : 1;
        if (p._n.startsWith(t) || p._n.includes(" " + t)) s += 2;
    }
    return s;
}

function filtrar(f) {
    const toks = tokens(f.q || "");
    let res = PRODUCTOS.map(p => ({ p: p, s: toks.length ? puntuar(p, toks) : 1 }))
        .filter(x => x.s > 0)
        .filter(x => !f.cat || x.p.categoria === f.cat)
        .filter(x => f.max == null || x.p.precio <= f.max)
        .filter(x => !f.soloDisp || x.p.stock > 0);

    switch (f.orden) {
        case "nombre": res.sort((a, b) => a.p.nombre.localeCompare(b.p.nombre, "es")); break;
        case "precio-asc": res.sort((a, b) => a.p.precio - b.p.precio); break;
        case "precio-desc": res.sort((a, b) => b.p.precio - a.p.precio); break;
        default: if (toks.length) res.sort((a, b) => b.s - a.s);
    }
    return res.map(x => x.p);
}

/* "¿Quisiste decir…?": corrige errores de tipeo con distancia de Levenshtein */
function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
        const cur = [i];
        for (let j = 1; j <= n; j++)
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = cur;
    }
    return prev[n];
}

const VOCAB = (function () {
    const m = new Map();
    PRODUCTOS.forEach(p => {
        [p.nombre, p.categoria].concat(p.etiquetas || []).forEach(txt =>
            String(txt).toLowerCase().split(/\s+/).forEach(w => {
                const k = norm(w);
                if (k.length >= 3 && !m.has(k)) m.set(k, w);
            }));
    });
    return m;
})();

function quisisteDecir(q) {
    const originales = norm(q).split(/\s+/).filter(Boolean);
    if (!originales.length) return null;
    const salida = [];
    for (const o of originales) {
        const t = stem(o);
        if (PRODUCTOS.some(p => p._h.includes(t))) { salida.push(o); continue; }
        let mejor = null, dist = 99;
        VOCAB.forEach((display, clave) => {
            const d = lev(t, stem(clave));
            if (d < dist) { dist = d; mejor = display; }
        });
        const limite = t.length <= 4 ? 1 : 2;
        if (!mejor || dist > limite) return null;
        salida.push(mejor);
    }
    const texto = salida.join(" ");
    return norm(texto) === norm(q) ? null : texto;
}

function tarjetaHTML(p) {
    const agotado = p.stock < 1;
    return `<article class="tarjeta-producto tarjeta-pro${agotado ? " agotado" : ""}">
        <a class="enlace-producto" href="detalleProducto.html?id=${encodeURIComponent(p.id)}">
            <div class="espacio-imagen"><img src="${esc(p.imagen)}" alt="${esc(p.nombre)}" loading="lazy"></div>
            <p>${esc(p.nombre.toUpperCase())}</p>
        </a>
        <div class="tarjeta-pie">
            <span class="tarjeta-precio">${dinero(p.precio)}</span>
            <button type="button" class="tarjeta-agregar" data-agregar="${esc(p.id)}"${agotado ? " disabled" : ""}
                aria-label="${agotado ? "Agotado: " : "Agregar al carrito: "}${esc(p.nombre)}">${agotado ? "Agotado" : "Agregar"}</button>
        </div>
    </article>`;
}

const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* --- página PRODUCTOS (con filtros) --- */
function iniciarProductos() {
    const lista = $("#listaProductos");
    if (!lista) return;

    const params = new URLSearchParams(location.search);
    const f = {
        q: params.get("q") || "",
        cat: CATEGORIAS.includes(params.get("cat")) ? params.get("cat") : "",
        max: Math.min(PRECIO_TOPE, parseInt(params.get("max"), 10) || PRECIO_TOPE),
        orden: ["relevancia", "nombre", "precio-asc", "precio-desc"].includes(params.get("orden")) ? params.get("orden") : "relevancia",
        soloDisp: params.get("disp") === "1"
    };

    const inpQ = $("#fq"), rango = $("#fprecio"), salidaPrecio = $("#fprecioVal"),
          orden = $("#forden"), disp = $("#fdisp"), chips = $("#fchips");

    rango.max = PRECIO_TOPE; rango.step = 1000; rango.min = 0;
    chips.innerHTML = ["", ...CATEGORIAS].map(c =>
        `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="false">${c ? esc(c) : "Todos"}</button>`).join("");

    function pintarControles() {
        inpQ.value = f.q; rango.value = f.max; orden.value = f.orden; disp.checked = f.soloDisp;
        salidaPrecio.textContent = f.max >= PRECIO_TOPE ? "sin límite" : dinero(f.max);
        $$(".chip", chips).forEach(c => {
            const on = c.dataset.cat === f.cat;
            c.classList.toggle("activo", on); c.setAttribute("aria-pressed", on);
        });
    }

    function render() {
        const res = filtrar({ q: f.q, cat: f.cat, max: f.max >= PRECIO_TOPE ? null : f.max, orden: f.orden, soloDisp: f.soloDisp });
        lista.innerHTML = res.map(tarjetaHTML).join("");
        $("#resumenProductos").textContent = res.length === 0
            ? "No hay productos que coincidan con tu búsqueda."
            : `Mostrando ${res.length} de ${PRODUCTOS.length} productos`;

        const vacio = $("#sinResultados");
        vacio.hidden = res.length > 0;
        if (!res.length) {
            const sug = f.q ? quisisteDecir(f.q) : null;
            $("#sinResultadosTexto").innerHTML = f.q
                ? `No encontramos «${esc(f.q)}» con esos filtros.` : "No hay productos con esos filtros.";
            const bs = $("#btnSugerencia");
            bs.hidden = !sug;
            if (sug) { bs.textContent = `¿Quisiste decir «${sug}»?`; bs.dataset.q = sug; }
        }

        const p = new URLSearchParams();
        if (f.q) p.set("q", f.q);
        if (f.cat) p.set("cat", f.cat);
        if (f.max < PRECIO_TOPE) p.set("max", f.max);
        if (f.orden !== "relevancia") p.set("orden", f.orden);
        if (f.soloDisp) p.set("disp", "1");
        history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : ""));
    }

    const cambio = () => { salidaPrecio.textContent = f.max >= PRECIO_TOPE ? "sin límite" : dinero(f.max); render(); };
    inpQ.addEventListener("input", debounce(() => { f.q = inpQ.value; render(); }, 150));
    rango.addEventListener("input", () => { f.max = +rango.value; cambio(); });
    orden.addEventListener("change", () => { f.orden = orden.value; render(); });
    disp.addEventListener("change", () => { f.soloDisp = disp.checked; render(); });
    chips.addEventListener("click", e => {
        const c = e.target.closest(".chip"); if (!c) return;
        f.cat = c.dataset.cat; pintarControles(); render();
    });
    $("#formFiltros").addEventListener("submit", e => e.preventDefault());
    const limpiar = () => { Object.assign(f, { q: "", cat: "", max: PRECIO_TOPE, orden: "relevancia", soloDisp: false }); pintarControles(); render(); inpQ.focus(); };
    $("#flimpiar").addEventListener("click", limpiar);
    $("#btnLimpiar2").addEventListener("click", limpiar);
    $("#btnSugerencia").addEventListener("click", e => { f.q = e.currentTarget.dataset.q; pintarControles(); render(); });

    pintarControles();
    render();
}

/* --- página BÚSQUEDA --- */
function iniciarBusqueda() {
    const inp = $("#bq");
    if (!inp) return;
    const cont = $("#resultadosBusqueda");
    inp.value = new URLSearchParams(location.search).get("q") || "";

    $("#bCategorias").innerHTML = CATEGORIAS.map(c => {
        const n = PRODUCTOS.filter(p => p.categoria === c).length;
        return `<li><a href="productos.html?cat=${encodeURIComponent(c)}">${esc(c)} <span>(${n})</span></a></li>`;
    }).join("");

    function render() {
        const q = inp.value.trim();
        const res = filtrar({ q: q });
        cont.innerHTML = res.map(tarjetaHTML).join("");
        const msg = $("#bMensaje"), sug = $("#bSugerencia");
        sug.hidden = true;

        if (!q) {
            msg.textContent = "Escribe el nombre de un producto, un santo o una categoría. Mientras tanto, estos son nuestros productos:";
        } else if (!res.length) {
            msg.textContent = `No encontramos «${q}»…`;
            const s = quisisteDecir(q);
            if (s) { sug.hidden = false; sug.textContent = `¿Quisiste decir «${s}»?`; sug.dataset.q = s; }
        } else {
            msg.textContent = `${res.length} ${res.length === 1 ? "resultado" : "resultados"} para «${q}»`;
        }
        const p = new URLSearchParams(); if (q) p.set("q", q);
        history.replaceState(null, "", location.pathname + (q ? "?" + p : ""));
    }

    inp.addEventListener("input", debounce(render, 120));
    $("#formBusqueda").addEventListener("submit", e => { e.preventDefault(); render(); });
    $("#bSugerencia").addEventListener("click", e => { inp.value = e.currentTarget.dataset.q; render(); inp.focus(); });
    $("#bPopulares").addEventListener("click", e => {
        const b = e.target.closest("[data-q]"); if (!b) return;
        inp.value = b.dataset.q; render(); inp.focus();
    });
    render();
    inp.focus();
}

/* ---------- 7. DETALLE DE PRODUCTO ---------- */

function iniciarDetalle() {
    const cont = $("#detalle");
    if (!cont) return;
    const id = new URLSearchParams(location.search).get("id");
    const p = productoPorId(id);

    if (!p) {
        document.title = "Producto no encontrado | Librería Prensa Católica";
        cont.innerHTML = `<div class="estado-vacio"><h1>No encontramos ese producto</h1>
            <p>Puede que ya no esté disponible.</p><a class="boton-principal" href="productos.html">VER TODOS LOS PRODUCTOS</a></div>`;
        return;
    }

    document.title = p.nombre + " | Librería Prensa Católica";
    const agotado = p.stock < 1;
    let cant = 1;

    const relacionados = PRODUCTOS.filter(x => x.id !== p.id && x.categoria === p.categoria).slice(0, 4);

    cont.innerHTML = `
        <a href="productos.html" class="boton-regresar" aria-label="Volver a productos"><span aria-hidden="true">←</span></a>
        <section class="detalle-producto" aria-labelledby="nombreProducto">
            <div class="contenedor-imagen-producto"><img src="${esc(p.imagen)}" alt="${esc(p.nombre)}"></div>
            <div class="informacion-producto">
                <p class="categoria-producto">${esc(p.categoria)}</p>
                <h1 class="nombre-producto" id="nombreProducto">${esc(p.nombre)}</h1>
                <p class="descripcion-producto">${esc(p.descripcion)}</p>
                <p class="precio-producto">${dinero(p.precio)}</p>
                <p class="existencias-producto${agotado ? " sin-stock" : ""}">${
                    agotado ? "Producto agotado" :
                    p.stock <= 5 ? `¡Quedan ${p.stock} ${p.stock === 1 ? "unidad" : "unidades"}, apresúrate!` : "Disponible"}</p>
                ${agotado ? "" : `
                <p class="titulo-cantidad" id="tituloCant">Cantidad</p>
                <div class="selector-cantidad" role="group" aria-labelledby="tituloCant">
                    <button type="button" class="cantidad-boton" id="cMenos" aria-label="Disminuir cantidad">-</button>
                    <span class="cantidad" id="cValor" role="status" aria-live="polite">1</span>
                    <button type="button" class="cantidad-boton boton-mas" id="cMas" aria-label="Aumentar cantidad">+</button>
                </div>`}
                <button type="button" class="boton-carrito" id="btnAgregar"${agotado ? " disabled" : ""}>${agotado ? "AGOTADO" : "AGREGAR AL CARRITO"}</button>
            </div>
        </section>
        ${relacionados.length ? `<section class="relacionados" aria-labelledby="relTitulo">
            <h2 id="relTitulo">También te puede interesar</h2>
            <div class="lista-productos">${relacionados.map(tarjetaHTML).join("")}</div></section>` : ""}`;

    if (!agotado) {
        const val = $("#cValor");
        const poner = n => { cant = Math.max(1, Math.min(p.stock, n)); val.textContent = cant; };
        $("#cMenos").addEventListener("click", () => poner(cant - 1));
        $("#cMas").addEventListener("click", () => {
            if (cant >= p.stock) aviso(`Solo hay ${p.stock} unidades disponibles.`, "error"); else poner(cant + 1);
        });
        $("#btnAgregar").addEventListener("click", () => { agregarAlCarrito(p.id, cant); poner(1); });
    }
}

/* ---------- 8. CUENTAS: REGISTRO E INICIO DE SESIÓN ----------
   Todo se guarda en el navegador (localStorage) porque el sitio no tiene servidor.
   Sirve para demostración; para un sitio real las cuentas deben vivir en un backend. */

const Cuentas = {
    usuarios: () => Almacen.leer("usuarios", []),
    sesion: () => Almacen.leer("sesion", null),

    async hash(clave, sal) {
        const enc = new TextEncoder();
        if (window.crypto && crypto.subtle) {
            const k = await crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveBits"]);
            const bits = await crypto.subtle.deriveBits(
                { name: "PBKDF2", salt: enc.encode(sal), iterations: 100000, hash: "SHA-256" }, k, 256);
            return "p:" + Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, "0")).join("");
        }
        let h = 5381; // respaldo para navegadores sin crypto.subtle
        const s = sal + ":" + clave;
        for (let r = 0; r < 2000; r++) for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
        return "s:" + h.toString(16);
    },

    async registrar(d) {
        const lista = this.usuarios();
        if (lista.some(u => norm(u.usuario) === norm(d.usuario))) return { campo: "usuario", error: "Ese nombre de usuario ya está en uso." };
        if (lista.some(u => norm(u.correo) === norm(d.correo))) return { campo: "correo", error: "Ya existe una cuenta con ese correo." };
        const sal = Math.random().toString(36).slice(2) + Date.now().toString(36);
        lista.push({ nombre: d.nombre, correo: d.correo, usuario: d.usuario, sal: sal, clave: await this.hash(d.clave, sal), creado: new Date().toISOString() });
        Almacen.guardar("usuarios", lista);
        Almacen.guardar("sesion", { nombre: d.nombre, correo: d.correo, usuario: d.usuario });
        return { ok: true };
    },

    async ingresar(id, clave) {
        const u = this.usuarios().find(x => norm(x.usuario) === norm(id) || norm(x.correo) === norm(id));
        if (!u || u.clave !== await this.hash(clave, u.sal)) return { error: "Usuario o contraseña incorrectos." };
        Almacen.guardar("sesion", { nombre: u.nombre, correo: u.correo, usuario: u.usuario });
        return { ok: true };
    },

    salir() { try { localStorage.removeItem("sesion"); } catch (e) {} }
};

function vistaAuthHTML(vista, enPagina) {
    const cerrar = enPagina ? "" : `<button id="cerrarLogin" type="button" aria-label="Cerrar">×</button>`;
    const logo = `<img src="imagenes/logo.png" alt="Librería Prensa Católica" class="login-logo">`;
    const ses = Cuentas.sesion();

    if (ses) {
        const mios = Almacen.leer("pedidos", []).filter(p => p.usuario === ses.usuario || norm(p.correo) === norm(ses.correo)).slice(-3).reverse();
        return `${cerrar}${logo}
            <h2 class="auth-titulo">Hola, ${esc(ses.nombre.split(" ")[0])}</h2>
            <p class="auth-sub">${esc(ses.correo)}</p>
            <h3 class="auth-mini">Mis últimos pedidos</h3>
            ${mios.length ? `<ul class="auth-pedidos">${mios.map(p =>
                `<li><strong>${esc(p.numero)}</strong><span>${dinero(p.total)} · ${esc(p.estado)}</span></li>`).join("")}</ul>`
                : `<p class="auth-sub">Aún no tienes pedidos.</p>`}
            <button type="button" class="login-boton" data-salir>CERRAR SESIÓN</button>`;
    }

    if (vista === "registro") {
        return `${cerrar}${logo}
            <h2 class="auth-titulo">Crear cuenta</h2>
            <form data-form="registro" novalidate>
                ${campoHTML({ id: "rgNombre", label: "Nombre completo", auto: "name" })}
                ${campoHTML({ id: "rgCorreo", label: "Correo electrónico", tipo: "email", auto: "email" })}
                ${campoHTML({ id: "rgUsuario", label: "Usuario", auto: "username", extra: 'maxlength="20"' })}
                ${campoHTML({ id: "rgClave", label: "Contraseña", tipo: "clave", auto: "new-password" })}
                <p class="campo-ayuda">Mínimo 8 caracteres, con letras y números.</p>
                ${campoHTML({ id: "rgClave2", label: "Confirmar contraseña", tipo: "clave", auto: "new-password" })}
                <label class="campo-check"><input type="checkbox" id="rgAcepto" aria-describedby="rgAcepto-err">
                    <span>Acepto el tratamiento de mis datos personales (Ley 1581 de 2012).</span></label>
                <span class="campo-error" id="rgAcepto-err" aria-live="polite"></span>
                <p class="form-estado" data-estado role="alert"></p>
                <button type="submit" class="login-boton">CREAR CUENTA</button>
                <button type="button" class="login-registro" data-vista="login">¿Ya tienes cuenta? Inicia sesión</button>
            </form>`;
    }

    if (vista === "recuperar") {
        return `${cerrar}${logo}
            <h2 class="auth-titulo">Recuperar contraseña</h2>
            <form data-form="recuperar" novalidate>
                ${campoHTML({ id: "rcCorreo", label: "Correo electrónico", tipo: "email", auto: "email" })}
                <p class="form-estado" data-estado role="status"></p>
                <button type="submit" class="login-boton">ENVIAR INSTRUCCIONES</button>
                <button type="button" class="login-registro" data-vista="login">Volver a iniciar sesión</button>
            </form>`;
    }

    return `${cerrar}${logo}
        <h2 class="auth-titulo">Iniciar sesión</h2>
        <form data-form="login" novalidate>
            ${campoHTML({ id: "lgUsuario", label: "Usuario o correo", auto: "username" })}
            ${campoHTML({ id: "lgClave", label: "Contraseña", tipo: "clave", auto: "current-password" })}
            <button type="button" class="login-olvido" data-vista="recuperar">¿Olvidaste tu contraseña?</button>
            <p class="form-estado" data-estado role="alert"></p>
            <button type="submit" class="login-boton">INICIO DE SESIÓN</button>
            <p class="login-o">o conéctate con</p>
            <div class="login-redes">
                <button type="button" class="red-g" data-social aria-label="Continuar con Google">G</button>
                <button type="button" class="red-f" data-social aria-label="Continuar con Facebook">f</button>
            </div>
            <button type="button" class="login-registro" data-vista="registro">¿No tienes cuenta? Regístrate</button>
        </form>`;
}

function pintarAuth(el, vista) {
    el.innerHTML = vistaAuthHTML(vista, el.classList.contains("en-pagina"));
    const primero = $("input:not([type=checkbox]), [data-salir]", el);
    if (primero && (el.classList.contains("mostrar") || el.classList.contains("en-pagina"))) primero.focus();
}

function actualizarBotonCuenta() {
    const s = Cuentas.sesion();
    const b = $("#btnCuenta");
    if (!b) return;
    b.setAttribute("aria-label", s ? "Mi cuenta: " + s.nombre : "Iniciar sesión o crear cuenta");
    b.title = s ? s.nombre : "Mi cuenta";
    b.classList.toggle("con-sesion", !!s);
}

let focoCuenta = null;
function abrirCuenta() {
    cerrarCarrito();
    cerrarAccesibilidadPanel();
    const p = $("#panelLogin");
    focoCuenta = document.activeElement;
    p.classList.add("mostrar");
    $("#btnCuenta").setAttribute("aria-expanded", "true");
    pintarAuth(p, "login");
}
function cerrarCuenta() {
    const p = $("#panelLogin");
    if (!p || !p.classList.contains("mostrar")) return;
    p.classList.remove("mostrar");
    $("#btnCuenta").setAttribute("aria-expanded", "false");
    if (focoCuenta && document.contains(focoCuenta)) focoCuenta.focus();
}

function volverTrasIngresar(contenedor) {
    if (contenedor.classList.contains("en-pagina")) {
        const v = new URLSearchParams(location.search).get("volver");
        location.href = v && /^[\w-]+\.html$/i.test(v) ? v : "index.html";
    } else {
        pintarAuth(contenedor, "login");
    }
    actualizarBotonCuenta();
}

function iniciarCuentas() {
    const panel = $("#panelLogin");
    $("#btnCuenta").addEventListener("click", () => panel.classList.contains("mostrar") ? cerrarCuenta() : abrirCuenta());

    // Contenedor de la página (login.html / registro.html)
    const pag = $("#authPagina");
    if (pag) pintarAuth(pag, pag.dataset.vista || "login");

    document.addEventListener("click", e => {
        const cont = e.target.closest(".panel-login");
        if (e.target.closest("#cerrarLogin")) { cerrarCuenta(); return; }
        if (cont) {
            const v = e.target.closest("button[data-vista]");
            if (v) pintarAuth(cont, v.dataset.vista);
            if (e.target.closest("[data-salir]")) {
                Cuentas.salir(); actualizarBotonCuenta(); pintarAuth(cont, "login"); aviso("Cerraste sesión");
            }
            if (e.target.closest("[data-social]")) aviso("Pronto podrás ingresar con Google y Facebook. Por ahora usa tu usuario y contraseña.");
        } else if (panel.classList.contains("mostrar") && !e.target.closest("#btnCuenta")) {
            cerrarCuenta();
        }
    });
    document.addEventListener("keydown", e => {
        if (e.key === "Escape") cerrarCuenta();
        if (e.key === "Tab" && panel.classList.contains("mostrar")) atraparFoco(panel, e);
    });

    document.addEventListener("submit", async e => {
        const form = e.target.closest("form[data-form]");
        if (!form) return;
        e.preventDefault();
        const cont = form.closest(".panel-login");
        const estado = $("[data-estado]", form);
        const boton = $("button[type=submit]", form);
        estado.textContent = ""; estado.classList.remove("ok");

        if (form.dataset.form === "registro") {
            const clave = () => form.querySelector("#rgClave").value;
            const ok = validar(form, {
                rgNombre: v => v.length >= 3 ? "" : "Escribe tu nombre completo.",
                rgCorreo: R.correo,
                rgUsuario: v => /^[A-Za-z0-9_.]{4,20}$/.test(v) ? "" : "De 4 a 20 caracteres: letras, números, punto o guion bajo.",
                rgClave: v => (v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)) ? "" : "Mínimo 8 caracteres, con letras y números.",
                rgClave2: v => v === clave() ? "" : "Las contraseñas no coinciden.",
                rgAcepto: R.marcado("Debes aceptar el tratamiento de datos para crear la cuenta.")
            });
            if (!ok) return;
            boton.disabled = true;
            const r = await Cuentas.registrar({
                nombre: $("#rgNombre", form).value.trim(), correo: $("#rgCorreo", form).value.trim(),
                usuario: $("#rgUsuario", form).value.trim(), clave: clave()
            });
            boton.disabled = false;
            if (r.error) {
                const id = r.campo === "correo" ? "rgCorreo" : "rgUsuario";
                $("#" + id + "-err", form).textContent = r.error;
                $("#" + id, form).setAttribute("aria-invalid", "true");
                $("#" + id, form).focus();
                return;
            }
            aviso("¡Cuenta creada! Ya iniciaste sesión.");
            volverTrasIngresar(cont);
        }

        if (form.dataset.form === "login") {
            const ok = validar(form, {
                lgUsuario: R.requerido("Escribe tu usuario o correo."),
                lgClave: R.requerido("Escribe tu contraseña.")
            });
            if (!ok) return;
            boton.disabled = true;
            const r = await Cuentas.ingresar($("#lgUsuario", form).value.trim(), $("#lgClave", form).value);
            boton.disabled = false;
            if (r.error) { estado.textContent = r.error; return; }
            aviso("¡Bienvenido de nuevo!");
            volverTrasIngresar(cont);
        }

        if (form.dataset.form === "recuperar") {
            if (!validar(form, { rcCorreo: R.correo })) return;
            estado.classList.add("ok");
            estado.textContent = "Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña. (Demostración: el sitio aún no envía correos.)";
        }
    });

    actualizarBotonCuenta();
}

/* ---------- 9. PAGO CON PSE (CHECKOUT) ---------- */

const BANCOS = ["Bancolombia", "Banco de Bogotá", "Davivienda", "BBVA Colombia", "Banco de Occidente",
    "Banco Popular", "Banco AV Villas", "Banco Caja Social", "Scotiabank Colpatria", "Itaú", "Banco Agrario de Colombia",
    "Banco Falabella", "Banco Pichincha", "Banco GNB Sudameris", "Bancoomeva", "Nequi", "Daviplata", "Lulo Bank"];

const num = () => String(Math.floor(Math.random() * 1e4)).padStart(4, "0");
const nuevoNumeroPedido = () => { const d = new Date(); return "LPC-" + String(d.getFullYear()).slice(2) +
    String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + "-" + num(); };

/* ***** PUNTO DE CONEXIÓN CON UNA PASARELA REAL *****
   Esta función SIMULA el flujo de PSE (no se cobra nada). Para cobrar de verdad, reemplázala
   por la integración de un agregador de pagos que ofrezca PSE (Wompi, ePayco, PayU, Mercado Pago,
   Bold, etc.): el pedido se crea en tu servidor, se redirige al banco y el resultado vuelve por
   una URL de retorno / webhook. Los datos de este formulario (banco, tipo de persona, documento)
   son los mismos que pide PSE. */
function procesarPagoPSE(pedido) {
    return new Promise(resolve => {
        const prev = document.activeElement;
        const m = document.createElement("div");
        m.className = "pse-fondo";
        m.innerHTML = `<div class="pse-caja" role="dialog" aria-modal="true" aria-labelledby="pseTitulo" tabindex="-1">
            <p class="pse-demo">MODO DEMOSTRACIÓN · no se realiza ningún cobro real</p>
            <h2 id="pseTitulo">PSE – Pagos Seguros en Línea</h2>
            <div id="pseCuerpo"></div></div>`;
        document.body.appendChild(m);
        const caja = $(".pse-caja", m), cuerpo = $("#pseCuerpo", m);
        caja.focus();
        const trampa = e => { if (e.key === "Tab") atraparFoco(caja, e); };
        document.addEventListener("keydown", trampa);

        const fin = estado => {
            document.removeEventListener("keydown", trampa);
            m.remove();
            if (prev && document.contains(prev)) prev.focus();
            resolve({ estado: estado, cus: String(Math.floor(Math.random() * 9e9) + 1e9) });
        };

        cuerpo.innerHTML = `<div class="pse-espera"><div class="pse-spinner" aria-hidden="true"></div>
            <p role="status">Conectando con tu banco (${esc(pedido.pago.banco)})…</p></div>`;

        setTimeout(() => {
            cuerpo.innerHTML = `
                <dl class="pse-datos">
                    <div><dt>Banco</dt><dd>${esc(pedido.pago.banco)}</dd></div>
                    <div><dt>Comercio</dt><dd>${esc(CONFIG.tienda)}</dd></div>
                    <div><dt>Pedido</dt><dd>${esc(pedido.numero)}</dd></div>
                    <div><dt>Valor a pagar</dt><dd><strong>${dinero(pedido.total)}</strong></dd></div>
                </dl>
                <p class="pse-nota">Esta es una pantalla de práctica que representa el sitio de tu banco. Elige el resultado que quieres simular:</p>
                <div class="pse-botones">
                    <button type="button" class="boton-principal" data-r="APROBADA">Simular pago APROBADO</button>
                    <button type="button" class="boton-secundario" data-r="RECHAZADA">Simular pago RECHAZADO</button>
                    <button type="button" class="enlace-simple" data-r="CANCELADA">Cancelar y volver a la tienda</button>
                </div>`;
            const primero = $("[data-r]", cuerpo); if (primero) primero.focus();
            cuerpo.addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (b) fin(b.dataset.r); });
        }, 1800);
    });
}

function iniciarCheckout() {
    const cont = $("#checkout");
    if (!cont) return;
    let datos = Object.assign({ persona: "natural", tipoDoc: "CC" }, Almacen.leer("datosEnvio", {}));
    const ses = Cuentas.sesion();
    if (ses) { datos.nombre = datos.nombre || ses.nombre; datos.correo = datos.correo || ses.correo; }

    function pintarResumen() {
        const r = $("#resumenPedido");
        if (!r) return;
        const t = totales();
        r.innerHTML = `
            <h2>Resumen del pedido</h2>
            <ul class="resumen-lista">${carrito.map(i => { const p = productoPorId(i.id);
                return `<li><img src="${esc(p.imagen)}" alt=""><span class="r-nombre">${esc(p.nombre)}<small>Cantidad: ${i.cantidad}</small></span><span>${dinero(p.precio * i.cantidad)}</span></li>`; }).join("")}</ul>
            <div class="resumen-fila"><span>Subtotal</span><span>${dinero(t.subtotal)}</span></div>
            <div class="resumen-fila"><span>Envío</span><span>${t.envio ? dinero(t.envio) : "Se coordina con la tienda"}</span></div>
            <div class="resumen-fila resumen-total"><span>Total</span><span>${dinero(t.total)}</span></div>
            <button type="button" class="enlace-simple" id="editarCarrito">Editar carrito</button>`;
        $("#editarCarrito").addEventListener("click", abrirCarrito);
        const b = $("#btnPagar");
        if (b) b.textContent = "PAGAR CON PSE · " + dinero(t.total);
    }

    function pintarVacio() {
        cont.innerHTML = `<div class="estado-vacio"><h1>Tu carrito está vacío</h1>
            <p>Agrega algunos productos para continuar con la compra.</p>
            <a class="boton-principal" href="productos.html">VER PRODUCTOS</a></div>`;
    }

    function pintarForm() {
        if (!carrito.length) { pintarVacio(); return; }
        cont.innerHTML = `
        <h1 class="titulo-productos">FINALIZAR COMPRA</h1>
        <div class="checkout-grid">
            <form id="formCheckout" class="checkout-form" novalidate>
                <fieldset><legend>1. Datos de contacto y entrega</legend>
                    ${campoHTML({ id: "ckNombre", label: "Nombre completo", auto: "name" })}
                    <div class="fila-2">
                        ${campoHTML({ id: "ckCorreo", label: "Correo electrónico", tipo: "email", auto: "email" })}
                        ${campoHTML({ id: "ckTel", label: "Celular", tipo: "tel", auto: "tel-national", ph: "3001234567" })}
                    </div>
                    <div class="fila-2">
                        ${campoHTML({ id: "ckCiudad", label: "Ciudad / municipio", auto: "address-level2" })}
                        ${campoHTML({ id: "ckDireccion", label: "Dirección de entrega", auto: "street-address" })}
                    </div>
                    ${campoHTML({ id: "ckNotas", label: "Notas del pedido (opcional)", tipo: "textarea", req: false, filas: 2, extra: 'maxlength="300"' })}
                </fieldset>
                <fieldset><legend>2. Método de pago</legend>
                    <div class="metodo-pago" role="radiogroup" aria-label="Método de pago">
                        <label class="metodo activo"><input type="radio" name="metodo" value="PSE" checked>
                            <span><strong>PSE</strong> · Pagos Seguros en Línea<small>Paga con tu cuenta de ahorros o corriente. Serás redirigido a tu banco.</small></span></label>
                    </div>
                    <div class="fila-2">
                        ${campoHTML({ id: "ckPersona", label: "Tipo de persona", tipo: "select", opciones: [["natural", "Persona natural"], ["juridica", "Persona jurídica"]] })}
                        ${campoHTML({ id: "ckBanco", label: "Banco", tipo: "select", opciones: [["", "Selecciona tu banco"]].concat(BANCOS.map(b => [b, b])) })}
                    </div>
                    <div class="fila-2">
                        ${campoHTML({ id: "ckTipoDoc", label: "Tipo de documento", tipo: "select", opciones: [["CC", "Cédula de ciudadanía"], ["CE", "Cédula de extranjería"], ["NIT", "NIT"], ["PP", "Pasaporte"]] })}
                        ${campoHTML({ id: "ckDoc", label: "Número de documento", extra: 'inputmode="numeric"' })}
                    </div>
                </fieldset>
                <label class="campo-check"><input type="checkbox" id="ckAcepto" aria-describedby="ckAcepto-err">
                    <span>Acepto los términos de compra y el tratamiento de mis datos personales (Ley 1581 de 2012).</span></label>
                <span class="campo-error" id="ckAcepto-err" aria-live="polite"></span>
                <button type="submit" class="boton-principal boton-pagar" id="btnPagar">PAGAR CON PSE</button>
                <p class="form-estado" id="ckEstado" role="alert"></p>
            </form>
            <aside class="checkout-resumen" id="resumenPedido" aria-label="Resumen del pedido"></aside>
        </div>`;

        const f = $("#formCheckout");
        const poner = (id, v) => { if (v != null) $("#" + id, f).value = v; };
        poner("ckNombre", datos.nombre); poner("ckCorreo", datos.correo); poner("ckTel", datos.tel);
        poner("ckCiudad", datos.ciudad); poner("ckDireccion", datos.direccion); poner("ckNotas", datos.notas);
        poner("ckPersona", datos.persona); poner("ckBanco", datos.banco); poner("ckTipoDoc", datos.tipoDoc); poner("ckDoc", datos.doc);
        pintarResumen();
        f.addEventListener("submit", enviar);
    }

    async function enviar(e) {
        e.preventDefault();
        const f = e.currentTarget;
        const g = id => $("#" + id, f).value.trim();
        const ok = validar(f, {
            ckNombre: v => v.length >= 3 ? "" : "Escribe tu nombre completo.",
            ckCorreo: R.correo,
            ckTel: R.celular,
            ckCiudad: R.requerido("Escribe tu ciudad o municipio."),
            ckDireccion: v => v.length >= 6 ? "" : "Escribe una dirección completa (calle, número, barrio).",
            ckBanco: R.requerido("Selecciona tu banco."),
            ckDoc: v => g("ckTipoDoc") === "NIT"
                ? (/^\d{9,10}$/.test(v) ? "" : "El NIT debe tener 9 o 10 dígitos, sin guion.") : R.documento(v),
            ckAcepto: R.marcado("Debes aceptar los términos para continuar.")
        });
        if (!ok) return;

        datos = { nombre: g("ckNombre"), correo: g("ckCorreo"), tel: g("ckTel").replace(/[\s-]/g, ""), ciudad: g("ckCiudad"),
            direccion: g("ckDireccion"), notas: g("ckNotas"), persona: g("ckPersona"), banco: g("ckBanco"),
            tipoDoc: g("ckTipoDoc"), doc: g("ckDoc") };
        Almacen.guardar("datosEnvio", datos);

        const t = totales();
        const pedido = {
            numero: nuevoNumeroPedido(), fecha: new Date().toISOString(),
            usuario: ses ? ses.usuario : null, correo: datos.correo,
            cliente: { nombre: datos.nombre, tel: datos.tel, ciudad: datos.ciudad, direccion: datos.direccion, notas: datos.notas },
            items: carrito.map(i => { const p = productoPorId(i.id); return { id: p.id, nombre: p.nombre, precio: p.precio, cantidad: i.cantidad }; }),
            subtotal: t.subtotal, envio: t.envio, total: t.total,
            pago: { metodo: "PSE", banco: datos.banco, persona: datos.persona, tipoDoc: datos.tipoDoc, doc: datos.doc }
        };

        const btn = $("#btnPagar", f);
        btn.disabled = true;
        const r = await procesarPagoPSE(pedido);
        btn.disabled = false;
        pintarResultado(pedido, r);
    }

    function pintarResultado(pedido, r) {
        const fecha = new Date().toLocaleString("es-CO", { dateStyle: "long", timeStyle: "short" });
        if (r.estado === "APROBADA") {
            pedido.estado = "Pagado"; pedido.pago.cus = r.cus;
            const lista = Almacen.leer("pedidos", []); lista.push(pedido); Almacen.guardar("pedidos", lista);
            carrito = []; guardarCarrito(); cerrarCarrito();
            cont.innerHTML = `<div class="resultado resultado-ok">
                <div class="resultado-icono" aria-hidden="true">✓</div>
                <h1 tabindex="-1" id="resTitulo">¡Pago aprobado!</h1>
                <p>Gracias por tu compra, ${esc(pedido.cliente.nombre.split(" ")[0])}. Guarda estos datos por si necesitas comunicarte con la tienda.</p>
                <dl class="resultado-datos">
                    <div><dt>Número de pedido</dt><dd>${esc(pedido.numero)}</dd></div>
                    <div><dt>Código único de seguimiento (CUS)</dt><dd>${esc(r.cus)}</dd></div>
                    <div><dt>Banco</dt><dd>${esc(pedido.pago.banco)}</dd></div>
                    <div><dt>Fecha</dt><dd>${esc(fecha)}</dd></div>
                    <div><dt>Total pagado</dt><dd>${dinero(pedido.total)}</dd></div>
                    <div><dt>Entrega en</dt><dd>${esc(pedido.cliente.direccion)}, ${esc(pedido.cliente.ciudad)}</dd></div>
                </dl>
                <p class="pse-demo pse-demo-inline">Transacción de demostración: no se realizó ningún cobro real.</p>
                <a class="boton-principal" href="productos.html">SEGUIR COMPRANDO</a></div>`;
        } else {
            const cancel = r.estado === "CANCELADA";
            cont.innerHTML = `<div class="resultado resultado-error">
                <div class="resultado-icono" aria-hidden="true">!</div>
                <h1 tabindex="-1" id="resTitulo">${cancel ? "Cancelaste el pago" : "Pago rechazado"}</h1>
                <p>${cancel ? "No se realizó ningún cobro." : "Tu banco no aprobó la transacción. No se realizó ningún cobro."} Tus productos siguen en el carrito.</p>
                <button type="button" class="boton-principal" id="reintentar">INTENTAR DE NUEVO</button>
                <a class="enlace-simple" href="productos.html">Seguir comprando</a></div>`;
            $("#reintentar").addEventListener("click", pintarForm);
        }
        const h = $("#resTitulo"); if (h) h.focus();
        window.scrollTo({ top: 0 });
    }

    // si el carrito cambia mientras se llena el formulario
    document.addEventListener("carrito:cambio", () => {
        if (!$("#formCheckout")) return;
        if (!carrito.length) pintarVacio(); else pintarResumen();
    });

    pintarForm();
}

/* ---------- 10. FORMULARIO DE AYUDA ---------- */

function iniciarAyuda() {
    const f = $("#formAyuda");
    if (!f) return;
    const msg = $("#ayMensaje", f), cont = $("#ayContador"), estado = $("#ayEstado");
    msg.addEventListener("input", () => { cont.textContent = msg.value.length + " / 600"; });

    f.addEventListener("submit", async e => {
        e.preventDefault();
        estado.textContent = ""; estado.className = "form-estado";
        const ok = validar(f, {
            ayNombre: v => v.length >= 2 ? "" : "Escribe tu nombre.",
            ayCorreo: R.correo,
            ayTel: v => !v ? "" : R.celular(v),
            ayAsunto: R.requerido("Selecciona sobre qué quieres saber."),
            ayMensaje: v => v.length >= 10 ? "" : "Cuéntanos un poco más (mínimo 10 caracteres).",
            ayAcepto: R.marcado("Debes autorizar el tratamiento de datos para enviar el mensaje.")
        });
        if (!ok) return;

        const d = { nombre: $("#ayNombre", f).value.trim(), correo: $("#ayCorreo", f).value.trim(),
            telefono: $("#ayTel", f).value.trim(), asunto: $("#ayAsunto", f).value, mensaje: msg.value.trim(),
            fecha: new Date().toISOString() };
        const boton = $("button[type=submit]", f);
        boton.disabled = true;

        try {
            if (CONFIG.formEndpoint) {
                const r = await fetch(CONFIG.formEndpoint, { method: "POST",
                    headers: { "Content-Type": "application/json", "Accept": "application/json" },
                    body: JSON.stringify({ nombre: d.nombre, email: d.correo, telefono: d.telefono, asunto: d.asunto, mensaje: d.mensaje }) });
                if (!r.ok) throw new Error("Respuesta " + r.status);
            } else {
                const guardados = Almacen.leer("mensajes", []); guardados.push(d); Almacen.guardar("mensajes", guardados);
                if (CONFIG.correo) {
                    location.href = "mailto:" + CONFIG.correo + "?subject=" + encodeURIComponent(d.asunto + " — " + d.nombre) +
                        "&body=" + encodeURIComponent(d.mensaje + "\n\n" + d.nombre + "\n" + d.correo + (d.telefono ? "\n" + d.telefono : ""));
                } else {
                    console.warn("[Ayuda] Configura CONFIG.formEndpoint o CONFIG.correo en datos.js para recibir los mensajes.");
                }
            }
            estado.classList.add("ok");
            estado.textContent = "¡Gracias, " + d.nombre.split(" ")[0] + "! Recibimos tu mensaje y te responderemos pronto.";
            f.reset(); cont.textContent = "0 / 600";
            $$("[aria-invalid]", f).forEach(x => x.removeAttribute("aria-invalid"));
        } catch (err) {
            estado.classList.add("error");
            estado.textContent = "No pudimos enviar tu mensaje. Revisa tu conexión e inténtalo de nuevo.";
        }
        boton.disabled = false;
    });
}

/* ---------- 11. ARRANQUE ---------- */

function iniciar() {
    montarEstructura();
    Acc.iniciar();
    iniciarCarrito();
    iniciarCuentas();
    iniciarAyuda();

    switch (document.body.dataset.pagina) {
        case "inicio": iniciarCarrusel(); break;
        case "productos": iniciarProductos(); break;
        case "busqueda": iniciarBusqueda(); break;
        case "detalle": iniciarDetalle(); break;
        case "checkout": iniciarCheckout(); break;
    }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
else iniciar();

})();
