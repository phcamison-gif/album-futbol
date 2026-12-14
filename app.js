// 1. PEGA AQUÍ EL ENLACE CSV QUE TE DIO GOOGLE SHEETS
const URL_GOOGLE_SHEETS_CSV = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ2LW4okOMZ7j5RY5AntOd6BGCeHnCff8pQJ0tbeKQ5kpFgdPVFSrkNNLPLY_SC7mMRF1QU1aWAI2MU/pub?gid=0&single=true&output=csv";

const STORAGE_KEY = "album_futbol_progreso_v1";
let COLECCION_CARTAS = [];
let cartasConseguidas = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let cartaGirada = false;

const gridAlbum = document.getElementById("grid-album");
const contadorProgreso = document.getElementById("contador-progreso");
const visorModal = document.getElementById("visor-modal");
const carta3D = document.getElementById("carta-3d");
const visorBrillo = document.getElementById("visor-brillo");

// Leer el CSV de tu Google Sheets
function parsearCSV(textoCSV) {
  const lineas = textoCSV.trim().split("\n");
  const cabeceras = lineas[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));

  return lineas.slice(1).map(linea => {
    const valores = linea.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(v => v.trim().replace(/^"|"$/g, ""));
    const fila = {};
    cabeceras.forEach((col, i) => {
      fila[col] = valores[i] || "";
    });

    return {
      id: fila["ID"] || "",
      codigo: fila["Código"] || fila["Codigo"] || "SIN-COD",
      nombre: fila["Nombre"] || "",
      posicion: fila["Posición"] || fila["Posicion"] || "",
      equipo: fila["Equipo"] || "",
      rareza: fila["Rareza"] || "Base",
      escudo: fila["Escudo"] || "",
      imagen: `cartas/${fila["ID"]}.png`
    };
  }).filter(c => c.id !== "" && c.nombre !== "");
}

// Descargar datos en vivo desde Google Sheets
async function cargarColeccionDesdeSheets() {
  gridAlbum.innerHTML = "<p style='color:#94a3b8'>Cargando colección desde Google Sheets...</p>";
  try {
    const respuesta = await fetch(URL_GOOGLE_SHEETS_CSV);
    const textoCSV = await respuesta.text();
    COLECCION_CARTAS = parsearCSV(textoCSV);
    renderizarAlbum();
  } catch (error) {
    gridAlbum.innerHTML = "<p style='color:#f87171'>Error al conectar con Google Sheets. Revisa el enlace CSV.</p>";
    console.error(error);
  }
}

function guardarProgreso() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cartasConseguidas));
}

function renderizarAlbum() {
  gridAlbum.innerHTML = "";
  let totalConseguidas = 0;

  COLECCION_CARTAS.forEach((carta) => {
    const laTengo = cartasConseguidas.includes(carta.id);
    if (laTengo) totalConseguidas++;

    const slot = document.createElement("div");
    slot.className = `slot-carta ${laTengo ? "conseguida" : "bloqueada"}`;

    if (laTengo) {
      slot.innerHTML = `
        <img src="${carta.imagen}" alt="${carta.nombre}" onerror="this.src='https://placehold.co/630x880/1e293b/94a3b8?text=${carta.codigo}+%0A+${encodeURIComponent(carta.nombre)}'">
      `;
      slot.addEventListener("click", () => abrirVisor3D(carta));
    } else {
      slot.innerHTML = `
        <div class="slot-codigo">${carta.codigo}</div>
        <div class="slot-nombre">${carta.nombre}</div>
      `;
    }

    gridAlbum.appendChild(slot);
  });

  contadorProgreso.textContent = `${totalConseguidas} / ${COLECCION_CARTAS.length} cartas`;
}

function aplicarTransformacion3D(rotarX = 0, rotarY = 0) {
  const baseGiroY = cartaGirada ? 180 : 0;
  carta3D.style.transform = `rotateX(${rotarX}deg) rotateY(${baseGiroY + rotarY}deg)`;
}

function alternarGiroCarta() {
  cartaGirada = !cartaGirada;
  aplicarTransformacion3D(0, 0);
}

function abrirVisor3D(carta) {
  cartaGirada = false;

  // Cara delantera
  const img = document.getElementById("visor-img");
  img.src = carta.imagen;
  img.onerror = () => {
    img.src = `https://placehold.co/630x880/1e293b/38bdf8?text=${carta.codigo}+%0A+${encodeURIComponent(carta.nombre)}`;
  };

  // Cara trasera
  document.getElementById("reverso-codigo").textContent = carta.codigo;
  document.getElementById("reverso-rareza").textContent = carta.rareza;
  document.getElementById("reverso-nombre").textContent = carta.nombre;
  document.getElementById("reverso-equipo").textContent = carta.equipo;
  document.getElementById("reverso-posicion").textContent = carta.posicion;
  document.getElementById("reverso-id").textContent = carta.id;

  const escudoBox = document.getElementById("reverso-escudo-box");
  const escudoImg = document.getElementById("reverso-escudo");
  if (carta.escudo) {
    escudoBox.style.display = "flex";
    escudoImg.src = carta.escudo;
    escudoImg.onerror = () => { escudoBox.style.display = "none"; };
  } else {
    escudoBox.style.display = "none";
  }

  // Info inferior del modal
  document.getElementById("visor-codigo").textContent = carta.codigo;
  document.getElementById("visor-nombre").textContent = carta.nombre;
  document.getElementById("visor-detalles").textContent = `${carta.equipo} • ${carta.posicion} • ${carta.rareza}`;

  aplicarTransformacion3D(0, 0);
  visorModal.classList.remove("oculto");
}

function cerrarVisor() {
  visorModal.classList.add("oculto");
}

document.getElementById("btn-cerrar-modal").addEventListener("click", cerrarVisor);
document.getElementById("cerrar-modal-fondo").addEventListener("click", cerrarVisor);
document.getElementById("btn-girar-carta").addEventListener("click", alternarGiroCarta);
carta3D.addEventListener("click", alternarGiroCarta);

function manejarMovimiento3D(clientX, clientY) {
  const rect = carta3D.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const rotarY = ((x - rect.width / 2) / (rect.width / 2)) * 18;
  const rotarX = ((rect.height / 2 - y) / (rect.height / 2)) * 18;

  aplicarTransformacion3D(rotarX, rotarY);

  const porcX = (x / rect.width) * 100;
  const porcY = (y / rect.height) * 100;
  visorBrillo.style.background = `radial-gradient(circle at ${porcX}% ${porcY}%, rgba(255,255,255,0.45) 0%, rgba(56,189,248,0.2) 35%, transparent 70%)`;
}

carta3D.addEventListener("mousemove", (e) => manejarMovimiento3D(e.clientX, e.clientY));
carta3D.addEventListener("mouseleave", () => aplicarTransformacion3D(0, 0));
carta3D.addEventListener("touchmove", (e) => {
  e.preventDefault();
  carta3D.classList.add("activa");
  manejarMovimiento3D(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });
carta3D.addEventListener("touchend", () => {
  carta3D.classList.remove("activa");
  aplicarTransformacion3D(0, 0);
});

document.getElementById("btn-demo-desbloquear").addEventListener("click", () => {
  cartasConseguidas = COLECCION_CARTAS.map((c) => c.id);
  guardarProgreso();
  renderizarAlbum();
});

document.getElementById("btn-demo-reiniciar").addEventListener("click", () => {
  cartasConseguidas = [];
  guardarProgreso();
  renderizarAlbum();
});

// Arrancar cargando desde Google Sheets
cargarColeccionDesdeSheets();
