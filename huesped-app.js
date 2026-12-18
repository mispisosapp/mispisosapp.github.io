// Página del huésped: un formulario por viajero que habla con la función
// «huesped» de Supabase. Todo va por POST con el código del enlace en el
// cuerpo ({t, accion: 'leer' | 'guardar', datos}); el código llega a la
// página detrás de «#», así que no viaja al cargarla.
'use strict';

/**
 * Largo máximo de cada casilla: los topes de SES (6/11), con sitio para los
 * espacios y puntos que se quitan al guardar (documento, soporte y teléfono).
 */
const LARGOS = {
  nombre: 50, apellido1: 50, apellido2: 50, documento: 20, soporte: 12,
  direccion: 180, localidad: 100, codigo_postal: 10, telefono: 25, correo: 200,
  buscar_municipio: 100,
};

/** Las cifras de un teléfono, todas (como las cuenta la base de datos). */
function cifrasTelefono(t) {
  return String(t || '').replace(/[^0-9]/g, '').length;
}

const TEXTOS = {
  es: {
    titulo: 'Registro de viajeros', otroIdioma: 'English', cargando: 'Cargando…',
    enlaceMalo: 'Este enlace no es válido o ha caducado. Pide uno nuevo al alojamiento.',
    sinResponsable: 'El alojamiento aún no ha puesto su nombre y su correo de contacto. Pídele que los ponga y vuelve a abrir el enlace.',
    sinRed: 'No se ha podido conectar. Revisa la conexión y vuelve a intentarlo.',
    reintentar: 'Reintentar', estancia: (a, b) => `Del ${a} al ${b}`,
    registrados: (n, m) => `Viajeros registrados: ${n} de ${m}`,
    viajero: (n, m) => `Viajero ${n} de ${m}`,
    intro: 'La ley obliga al alojamiento a registrar a cada viajero. Rellena un formulario por persona, también los niños.',
    nombre: 'Nombre', apellido1: 'Primer apellido', apellido2: 'Segundo apellido',
    apellido2Ayuda: '(obligatorio con DNI)', nacimiento: 'Fecha de nacimiento', sexo: 'Sexo',
    hombre: 'Hombre', mujer: 'Mujer', otro: 'Otro', nacionalidad: 'Nacionalidad',
    elige: 'Elige…', tipoDoc: 'Documento', dni: 'DNI (España)', nie: 'NIE (España)',
    pasaporte: 'Pasaporte', otroDoc: 'Otro documento (por ejemplo, carné de identidad de otro país)', documento: 'Número de documento',
    docAyuda: '(obligatorio desde los 18 años)', soporte: 'Número de soporte',
    docMenor: 'Con 14 años o más suele tener DNI. Si lo tiene, escríbelo.',
    soporteAyuda: '(en el DNI o el NIE, «Nº de soporte» o «IDESP», 9 caracteres)',
    residencia: 'País de residencia', direccion: 'Dirección', direccionAyuda: '(calle, número, piso)',
    municipio: 'Municipio', buscaMunicipio: 'Madrid, Vigo, Ourense…', localidad: 'Ciudad o localidad',
    cp: 'Código postal', telefono: 'Teléfono', correo: 'Correo electrónico',
    cpAyuda: '(de 2 a 10 letras o números; si en tu país no hay código postal, pregunta al alojamiento qué poner)',
    cpFuera: 'De 2 a 10 letras o números, sin barras ni puntos.',
    contactoAyuda: 'Pon al menos un teléfono o un correo.',
    // El adulto dice lo que es del menor; el menor, lo que es del adulto (6/11):
    // cada lista solo tiene lo suyo, así no se puede poner al revés.
    parentesco: 'Si viajas con menores de 18 años, ¿qué eres tú de ellos?', ninguno: 'No viajo con menores',
    parentescoMenor: 'Es menor de 18 años: ¿qué es de la persona adulta con quien viaja?',
    ningunoMenor: 'Sin indicar (vale lo que diga el adulto)',
    guardar: 'Guardar viajero', guardando: 'Guardando…',
    guardado: (n) => `Guardado: ${n}.`,
    listo: 'Ya están todos los viajeros', gracias: 'Gracias. No tienes que hacer nada más.',
    legalTitulo: 'Protección de datos',
    legalResponsable: (nombre, correo) => (nombre
      ? `Responsable: ${nombre}, titular del alojamiento.`
      : 'Responsable: el titular del alojamiento.') + (correo ? ` Contacto: ${correo}.` : ''),
    legal: [
      'Finalidad: el registro de viajeros que exige la ley (Real Decreto 933/2021).',
      'Base legal: obligación legal (artículo 6.1.c del RGPD). Facilitar estos datos es obligatorio; sin ellos no se puede completar el parte.',
      'Se guardan 3 años y después se borran.',
      'Mis Pisos y Supabase los guardan por encargo del alojamiento, en servidores de la Unión Europea. Si algún proveedor los trata fuera de la Unión Europea, lo hace con las garantías del RGPD.',
      'Esta página la ofrece Mis Pisos por encargo del alojamiento; quién es Mis Pisos y cómo contactar, en mispisosapp.github.io/privacidad.html. Está alojada en GitHub Pages (GitHub Inc.), que ve tu dirección de internet al abrirla; los datos que escribes no pasan por GitHub.',
    ],
    // A quién se comunican, según la comunidad del alojamiento (como el PDF del parte).
    legalDestino: {
      ses: 'Los datos se comunican al Ministerio del Interior.',
      mossos: "Los datos se comunican a los Mossos d'Esquadra.",
      ertzaintza: 'Los datos se comunican a la Ertzaintza.',
    },
    legalDerechos: (correo) => (correo
      ? `Para ver, corregir o borrar tus datos, o limitar su tratamiento, escribe a ${correo}.`
      : 'Para ver, corregir o borrar tus datos, o limitar su tratamiento, dirígete al alojamiento.')
      + ' También puedes reclamar ante la Agencia Española de Protección de Datos:',
    revisa: 'Revisa los campos marcados.', obligatorio: 'Falta este dato.',
    docMal: 'El número no es correcto. Revisa la letra.', correoMal: 'El correo no es correcto.',
    pasaporteMal: 'El pasaporte lleva de 5 a 20 letras o números.',
    fechaMal: 'La fecha no es correcta.', municipioElige: 'Elige el municipio de la lista.',
    largo: (n) => `Como mucho ${n} caracteres.`, telefonoLargo: 'Como mucho 15 cifras.',
    telefonoMal: 'Escribe solo números, espacios y el prefijo con + (de 6 a 15 cifras).',
    cpMal: 'En España, el código postal tiene 5 cifras.',
    error: 'No se ha podido guardar.',
    // Lo que es el adulto del menor (Parentesco.delAdulto de la app).
    parentescos: {
      PM: 'Su padre o su madre', AB: 'Su abuelo o abuela', BA: 'Su bisabuelo o bisabuela',
      TI: 'Su tío o tía', HR: 'Su hermano o hermana', TU: 'Su tutor o tutora legal',
      CD: 'Su cuñado o cuñada', CY: 'Su cónyuge', SG: 'Su suegro o suegra', OT: 'Otra relación',
    },
    // Lo que es el menor del adulto (Parentesco.delMenor de la app).
    parentescosMenor: {
      HJ: 'Su hijo o hija', NI: 'Su nieto o nieta', BN: 'Su bisnieto o bisnieta',
      SB: 'Su sobrino o sobrina', HR: 'Su hermano o hermana', CD: 'Su cuñado o cuñada',
      CY: 'Su cónyuge', YN: 'Su yerno o nuera', OT: 'Otra relación',
    },
  },
  en: {
    titulo: 'Guest registration', otroIdioma: 'Español', cargando: 'Loading…',
    enlaceMalo: 'This link is not valid or has expired. Please ask your host for a new one.',
    sinResponsable: 'Your host has not added their name and contact email yet. Please ask them to add them and open the link again.',
    sinRed: 'Could not connect. Check your connection and try again.',
    reintentar: 'Try again', estancia: (a, b) => `From ${a} to ${b}`,
    registrados: (n, m) => `Guests registered: ${n} of ${m}`,
    viajero: (n, m) => `Guest ${n} of ${m}`,
    intro: 'Spanish law requires your host to register every guest. Please fill in one form per person, children included.',
    nombre: 'First name', apellido1: 'Surname', apellido2: 'Second surname',
    apellido2Ayuda: '(required with a Spanish DNI)', nacimiento: 'Date of birth', sexo: 'Sex',
    hombre: 'Male', mujer: 'Female', otro: 'Other', nacionalidad: 'Nationality',
    elige: 'Choose…', tipoDoc: 'Document', dni: 'DNI (Spanish ID card)', nie: 'NIE (Spanish foreigner ID)',
    pasaporte: 'Passport', otroDoc: 'Other document (for example, a non-Spanish ID card)', documento: 'Document number',
    docAyuda: '(required from age 18)', soporte: 'Support number',
    docMenor: 'At 14 or older they usually have an ID document. If they have one, please enter it.',
    soporteAyuda: '(on the DNI or NIE card, «Nº de soporte» or «IDESP», 9 characters)',
    residencia: 'Country of residence', direccion: 'Address', direccionAyuda: '(street, number, flat)',
    municipio: 'Town', buscaMunicipio: 'Madrid, Vigo, Ourense…', localidad: 'City or town',
    cp: 'Postcode', telefono: 'Phone', correo: 'Email',
    cpAyuda: '(2 to 10 letters or digits; if your country has no postcode, ask your host what to write)',
    cpFuera: '2 to 10 letters or digits, no slashes or dots.',
    contactoAyuda: 'Give at least a phone number or an email.',
    parentesco: 'If you travel with children under 18, what are you to them?', ninguno: 'Not travelling with children',
    parentescoMenor: 'Under 18: what are they to the adult they travel with?',
    ningunoMenor: 'Not stated (the adult\'s answer is used)',
    guardar: 'Save guest', guardando: 'Saving…',
    guardado: (n) => `Saved: ${n}.`,
    listo: 'All guests are registered', gracias: 'Thank you. There is nothing else to do.',
    legalTitulo: 'Data protection',
    legalResponsable: (nombre, correo) => (nombre
      ? `Data controller: ${nombre}, owner of the accommodation.`
      : 'Data controller: the owner of the accommodation.') + (correo ? ` Contact: ${correo}.` : ''),
    legal: [
      'Purpose: the guest register required by Spanish law (Royal Decree 933/2021).',
      'Legal basis: legal obligation (Article 6(1)(c) GDPR). Providing these details is mandatory; without them the guest register cannot be completed.',
      'They are kept for 3 years and then deleted.',
      'Mis Pisos and Supabase store them on behalf of the accommodation, on servers in the European Union. If any provider processes them outside the European Union, it does so with the safeguards required by the GDPR.',
      'This page is provided by Mis Pisos on behalf of the accommodation; who Mis Pisos is and how to contact it: mispisosapp.github.io/privacidad.html. It is hosted on GitHub Pages (GitHub Inc.), which sees your IP address when you open it; the details you enter do not pass through GitHub.',
    ],
    legalDestino: {
      ses: 'The details are sent to the Spanish Ministry of the Interior.',
      mossos: "The details are sent to the Mossos d'Esquadra.",
      ertzaintza: 'The details are sent to the Ertzaintza.',
    },
    legalDerechos: (correo) => (correo
      ? `To access, correct or delete your details, or restrict their processing, write to ${correo}.`
      : 'To access, correct or delete your details, or restrict their processing, contact the accommodation.')
      + ' You can also complain to the Spanish Data Protection Agency:',
    revisa: 'Please check the highlighted fields.', obligatorio: 'This field is required.',
    docMal: 'The number is not correct. Check the letter.', correoMal: 'The email is not correct.',
    pasaporteMal: 'The passport number has 5 to 20 letters or digits.',
    fechaMal: 'The date is not correct.', municipioElige: 'Choose the town from the list.',
    largo: (n) => `At most ${n} characters.`, telefonoLargo: 'At most 15 digits.',
    telefonoMal: 'Use only digits, spaces and the + prefix (6 to 15 digits).',
    cpMal: 'In Spain, the postcode has 5 digits.',
    error: 'Could not save.',
    parentescos: {
      PM: 'Their parent', AB: 'Their grandparent', BA: 'Their great-grandparent',
      TI: 'Their uncle or aunt', HR: 'Their brother or sister', TU: 'Their legal guardian',
      CD: 'Their brother- or sister-in-law', CY: 'Their spouse', SG: 'Their parent-in-law', OT: 'Other relationship',
    },
    parentescosMenor: {
      HJ: 'Their son or daughter', NI: 'Their grandchild', BN: 'Their great-grandchild',
      SB: 'Their nephew or niece', HR: 'Their brother or sister', CD: 'Their brother- or sister-in-law',
      CY: 'Their spouse', YN: 'Their son- or daughter-in-law', OT: 'Other relationship',
    },
  },
};

// Las reglas que devuelve el servidor vienen en español; en inglés se traducen las conocidas.
const REGLAS_EN = {
  'Ya están todos los viajeros de la reserva.': 'All guests for this booking are already registered.',
  'Este documento no coincide con el de la reserva. Escribe al alojamiento para corregirlo.': 'This document does not match the one on the booking. Please contact the accommodation to correct it.',
  'Revisa los datos: hay algún valor que no vale.': 'Please check the details: some value is not valid.',
  'Este enlace ya no admite más viajeros.': 'This link does not accept more guests.',
  'Este documento ya está apuntado en la reserva.': 'This document is already registered for this booking. You do not need to do anything else.',
  'Ya estás apuntado con este documento. Para cambiar algún dato, escribe al propietario.': 'You are already registered with this document. To change any details, write to the owner.',
  // Las de privado.comprobar_viajero (6/11).
  'El nombre es demasiado largo.': 'The first name is too long.',
  'El primer apellido es demasiado largo.': 'The surname is too long.',
  'El segundo apellido es demasiado largo.': 'The second surname is too long.',
  'Elige el tipo de documento: DNI, NIE, pasaporte u otro.': 'Choose the document type: DNI, NIE, passport or other.',
  'El número de documento es demasiado largo.': 'The document number is too long.',
  'Revisa el documento de identidad: el número o la letra no son correctos.': 'Please check the document: the number or the letter is not correct.',
  'El número de soporte es demasiado largo.': 'The support number is too long.',
  'La nacionalidad va con su código de 3 letras (por ejemplo, ESP).': 'Please choose the nationality from the list.',
  'Revisa la fecha de nacimiento.': 'Please check the date of birth.',
  'Elige el sexo: hombre, mujer u otro.': 'Please choose the sex: male, female or other.',
  'La dirección es demasiado larga.': 'The address is too long.',
  'La localidad es demasiado larga.': 'The city or town is too long.',
  'El municipio va con su código del INE de 5 cifras.': 'Please choose the town from the list.',
  'El país va con su código de 3 letras (por ejemplo, ESP).': 'Please choose the country from the list.',
  'Revisa el código postal.': 'Please check the postcode.',
  // El límite de intentos de la función (28/11).
  'Demasiados intentos. Vuelve a probar dentro de una hora.': 'Too many attempts. Please try again in an hour.',
  'Revisa el teléfono: solo números, espacios y el prefijo con +.': 'Please check the phone number: only digits, spaces and the + prefix.',
  'El correo es demasiado largo.': 'The email is too long.',
  'Revisa el correo: debe ser como nombre@ejemplo.com.': 'Please check the email: it should look like name@example.com.',
  'Elige el parentesco de la lista.': 'Please choose the relationship from the list.',
  'El parentesco está al revés: elige lo que eres tú del menor.': 'The relationship is the wrong way round: choose what you are to the child.',
  'El parentesco está al revés: elige lo que es el menor del adulto.': 'The relationship is the wrong way round: choose what the child is to the adult.',
};
const FALTA_EN = {
  'el nombre': 'first name', 'el primer apellido': 'surname', 'la fecha de nacimiento': 'date of birth',
  'el documento': 'document', 'el tipo de documento': 'document type', 'el número de soporte': 'support number',
  'el segundo apellido': 'second surname', 'la nacionalidad': 'nationality', 'el sexo': 'sex',
  'la dirección': 'address', 'el país': 'country of residence', 'el municipio': 'town',
  'la localidad': 'city or town', 'el código postal': 'postcode', 'un teléfono o un correo': 'a phone number or an email',
};

const app = document.getElementById('app');
const leerCodigo = () => {
  try { return decodeURIComponent(location.hash.replace(/^#(t=)?/, '')).trim(); } catch (e) { return ''; }
};
let codigo = leerCodigo();
let idioma = 'es';
try { idioma = sessionStorage.getItem('idioma') || ''; } catch (e) { idioma = ''; }
if (idioma !== 'es' && idioma !== 'en') idioma = (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en';
let estado = null;
let borrador = {};
let municipios = null;
let aviso = '';
let sinGuardar = false; // hay datos escritos que aún no se han enviado
let guardando = null; // el enlace con un envío en curso
const menosMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const t = () => TEXTOS[idioma];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const normal = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const fecha = (iso) => new Date(iso + 'T00:00:00Z');
const formatoFecha = (iso) => new Intl.DateTimeFormat(idioma === 'es' ? 'es-ES' : 'en-GB',
  { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(fecha(iso));

/** Llama a la función «huesped» con el código del enlace en el cuerpo. */
function llamar(accion, datos) {
  return fetch(window.FUNCION_HUESPED, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos ? { t: codigo, accion, datos } : { t: codigo, accion }),
    cache: 'no-store',
    credentials: 'omit',
  });
}

// «Del 5 al 8 de noviembre de 2026» / «From 5 to 8 November 2026».
function textoEstancia(entrada, salida) {
  const a = fecha(entrada), b = fecha(salida);
  const local = idioma === 'es' ? 'es-ES' : 'en-GB';
  const f = (d, opciones) => new Intl.DateTimeFormat(local, { ...opciones, timeZone: 'UTC' }).format(d);
  const mismoAno = a.getUTCFullYear() === b.getUTCFullYear();
  const mismoMes = mismoAno && a.getUTCMonth() === b.getUTCMonth();
  const desde = mismoMes ? f(a, { day: 'numeric' })
    : mismoAno ? f(a, { day: 'numeric', month: 'long' })
    : formatoFecha(entrada);
  return t().estancia(desde, formatoFecha(salida));
}

function edad(nacimiento, entrada) {
  const n = fecha(nacimiento), e = fecha(entrada);
  let anos = e.getUTCFullYear() - n.getUTCFullYear();
  if (e.getUTCMonth() < n.getUTCMonth() || (e.getUTCMonth() === n.getUTCMonth() && e.getUTCDate() < n.getUTCDate())) anos--;
  return anos;
}

function documentoValido(tipo, valor) {
  const d = valor.toUpperCase().replace(/[\s.-]/g, '');
  // El pasaporte, de 5 a 20 letras o números, como la app y la base de datos.
  if (tipo === 'pasaporte') return /^[A-Z0-9]{5,20}$/.test(d);
  if (tipo === 'dni' && !/^[0-9]{8}[A-Z]$/.test(d)) return false;
  if (tipo === 'nie' && !/^[XYZ][0-9]{7}[A-Z]$/.test(d)) return false;
  if (tipo !== 'dni' && tipo !== 'nie') return true;
  const cifras = tipo === 'nie' ? 'XYZ'.indexOf(d[0]) + d.slice(1, 8) : d.slice(0, 8);
  return 'TRWAGMYFPDXBNJZSQVHLCKE'[Number(cifras) % 23] === d[8];
}

/**
 * Quién responde de los datos y su correo de contacto (los da el servidor,
 * sin NIF); vacíos si no los sabe.
 */
function responsable() {
  const r = estado && estado.responsable;
  const texto = (x) => (typeof x === 'string' ? x.trim() : '');
  if (typeof r === 'string') return { nombre: r.trim(), correo: '' };
  if (r && typeof r === 'object') return { nombre: texto(r.nombre), correo: texto(r.correo) };
  return { nombre: '', correo: '' };
}

/**
 * A quién se comunican los datos según la comunidad del alojamiento: en
 * Cataluña, a los Mossos d'Esquadra; en el País Vasco, a la Ertzaintza; en las
 * demás, al Ministerio del Interior (SES.HOSPEDAJES), como el PDF del parte.
 */
function destino() {
  const c = (estado && typeof estado.comunidad === 'string' ? estado.comunidad : '').toLowerCase();
  if (c.includes('cataluña') || c.includes('catalunya')) return 'mossos';
  if (c.includes('país vasco') || c.includes('pais vasco') || c.includes('euskadi')) return 'ertzaintza';
  return 'ses';
}

/** Dónde dice quién ofrece la página (30/11): los textos legales de Mis Pisos. */
const ENLACE_LEGAL = 'mispisosapp.github.io/privacidad.html';

function avisoLegal() {
  const x = t();
  const { nombre, correo } = responsable();
  const [finalidad, ...resto] = x.legal;
  const lineas = [
    x.legalResponsable(nombre, correo),
    `${finalidad} ${x.legalDestino[destino()]}`,
    ...resto,
    x.legalDerechos(correo),
  ];
  const ultima = lineas.length - 1;
  return `<section class="legal" aria-labelledby="titulo-legal"><h2 id="titulo-legal">${esc(x.legalTitulo)}</h2>${lineas.map((l, i) =>
    `<p>${esc(l).replace(ENLACE_LEGAL, `<a href="https://${ENLACE_LEGAL}" target="_blank" rel="noopener noreferrer">${ENLACE_LEGAL}</a>`)}${i === ultima ? ' <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">www.aepd.es</a>.' : ''}</p>`).join('')}</section>`;
}

/** Una regla del servidor, en el idioma de la página si se conoce. */
function textoRegla(m) {
  if (idioma === 'es') return m;
  if (REGLAS_EN[m]) return REGLAS_EN[m];
  const falta = /^Falta (.+)\.$/.exec(m);
  if (falta && FALTA_EN[falta[1]]) return `Missing: ${FALTA_EN[falta[1]]}.`;
  return m;
}

function pintarCabecera() {
  document.getElementById('titulo').textContent = t().titulo;
  document.getElementById('idioma').textContent = t().otroIdioma;
  document.getElementById('idioma').lang = idioma === 'es' ? 'en' : 'es';
  document.documentElement.lang = idioma;
}

// La última carga pedida: la respuesta de un enlace anterior no se pinta, para
// no enseñar una reserva y guardar al viajero en otra.
let ultimaCarga = 0;

async function cargar() {
  const carga = ++ultimaCarga;
  pintarCabecera();
  app.innerHTML = `<p class="suave" role="status">${esc(t().cargando)}</p>`;
  if (!/^[0-9a-f]{64}$/.test(codigo)) { pintarMensaje(t().enlaceMalo); return; }
  try {
    const r = await llamar('leer');
    if (carga !== ultimaCarga) return;
    if (r.status === 404) { pintarMensaje(t().enlaceMalo); return; }
    if (r.status === 409) { pintarMensaje(t().sinResponsable); return; }
    if (!r.ok) throw new Error(String(r.status));
    const datos = await r.json();
    if (carga !== ultimaCarga) return;
    if (!datos || !Array.isArray(datos.viajeros) || typeof datos.plazas !== 'number') throw new Error('datos');
    estado = datos;
    // Sin nombre o sin correo del responsable, no se enseña el formulario (12/11).
    const { nombre, correo } = responsable();
    if (!nombre || !correo) { pintarMensaje(t().sinResponsable); return; }
    pintar();
  } catch (e) {
    if (carga !== ultimaCarga) return;
    pintarMensaje(t().sinRed, true);
  }
}

function pintarMensaje(texto, reintentar) {
  app.innerHTML = `<div class="tarjeta" role="alert"><p>${esc(texto)}</p>${reintentar ? `<button type="button" id="reintentar">${esc(t().reintentar)}</button>` : ''}</div>`;
  if (reintentar) document.getElementById('reintentar').onclick = cargar;
}

function opcionesPaises(elegido) {
  const lista = [...window.PAISES].sort((a, b) => (idioma === 'es' ? a[1] : a[2]).localeCompare(idioma === 'es' ? b[1] : b[2], idioma));
  return `<option value="">${esc(t().elige)}</option>` + lista.map((p) =>
    `<option value="${p[0]}"${p[0] === elegido ? ' selected' : ''}>${esc(idioma === 'es' ? p[1] : p[2])}</option>`).join('');
}

// `idControl` es el id de la casilla cuando no coincide con el del campo.
function campo(id, etiqueta, control, ayuda, idControl) {
  return `<div class="campo" data-campo="${id}"><label for="${idControl || id}">${esc(etiqueta)}${ayuda ? ` <span class="ayuda">${esc(ayuda)}</span>` : ''}</label>${control}<div class="error oculto" id="error-${id}"></div></div>`;
}

// Sin `autocompletar`, la casilla no la rellena el navegador. `extra` son atributos más.
function texto(id, tipo, autocompletar, extra) {
  const largo = LARGOS[id] ? ` maxlength="${LARGOS[id]}"` : '';
  return `<input id="${id}" name="${id}" type="${tipo || 'text'}" value="${esc(borrador[id] || '')}" autocomplete="${autocompletar || 'off'}"${largo}${extra ? ' ' + extra : ''}>`;
}

function seleccion(id, opciones) {
  return `<select id="${id}" name="${id}"><option value="">${esc(t().elige)}</option>${opciones.map(([v, e]) =>
    `<option value="${v}"${borrador[id] === v ? ' selected' : ''}>${esc(e)}</option>`).join('')}</select>`;
}

function pintar() {
  const x = t();
  pintarCabecera();
  const hechos = estado.viajeros.length;
  const cabecera = `<div class="tarjeta">
      <h1>${esc(estado.alojamiento)}${estado.habitacion ? ` · ${esc(estado.habitacion)}` : ''}</h1>
      <div class="suave">${esc(textoEstancia(estado.entrada, estado.salida))}</div>
      <div class="suave plazas">${esc(x.registrados(hechos, estado.plazas))}</div>
      ${hechos ? `<div class="chips">${estado.viajeros.map((n) => `<span class="chip"><span aria-hidden="true">✓ </span>${esc(n)}</span>`).join('')}</div>` : ''}
    </div>`;
  const nota = aviso ? `<div class="aviso" role="status">${esc(aviso)}</div>` : '';
  if (hechos >= estado.plazas) {
    app.innerHTML = cabecera + nota + `<div class="tarjeta hecho"><div class="icono" aria-hidden="true">✓</div><h2>${esc(x.listo)}</h2><p class="suave">${esc(x.gracias)}</p></div>
      ${avisoLegal()}`;
    return;
  }
  const esp = (borrador.pais || '') === 'ESP';
  const tarjetaDoc = borrador.tipo_documento === 'dni' || borrador.tipo_documento === 'nie';
  const anos = borrador.fecha_nacimiento && borrador.fecha_nacimiento <= estado.entrada
    ? edad(borrador.fecha_nacimiento, estado.entrada) : null;
  const adulto = anos !== null && anos >= 18;
  const menor = anos !== null && anos >= 0 && anos < 18;
  // De 14 a 17 sin documento: solo un aviso (SES lo pide desde los 18).
  const avisoDoc = menor && anos >= 14;
  // El adulto, lo que es del menor; el menor, lo que es del adulto.
  const opcionesParentesco = adulto ? x.parentescos : x.parentescosMenor;
  app.innerHTML = cabecera + nota + `<form class="tarjeta" id="formulario" novalidate>
      <h2>${esc(x.viajero(hechos + 1, estado.plazas))}</h2>
      <p class="suave">${esc(x.intro)}</p>
      ${campo('nombre', x.nombre, texto('nombre', 'text', 'given-name'))}
      <div class="fila">
        ${campo('apellido1', x.apellido1, texto('apellido1', 'text', 'family-name'))}
        ${campo('apellido2', x.apellido2, texto('apellido2'), x.apellido2Ayuda)}
      </div>
      <div class="fila">
        ${campo('fecha_nacimiento', x.nacimiento, texto('fecha_nacimiento', 'date', 'bday'))}
        ${campo('sexo', x.sexo, seleccion('sexo', [['hombre', x.hombre], ['mujer', x.mujer], ['otro', x.otro]]))}
      </div>
      ${campo('nacionalidad', x.nacionalidad, `<select id="nacionalidad" name="nacionalidad" autocomplete="off">${opcionesPaises(borrador.nacionalidad)}</select>`)}
      <div class="fila">
        ${campo('tipo_documento', x.tipoDoc, seleccion('tipo_documento', [['dni', x.dni], ['nie', x.nie], ['pasaporte', x.pasaporte], ['otro', x.otroDoc]]))}
        ${campo('documento', x.documento, texto('documento', 'text', '', 'spellcheck="false" autocapitalize="characters"'), x.docAyuda)}
      </div>
      ${avisoDoc ? `<p class="suave${sinDocumento() ? '' : ' oculto'}" id="aviso-documento">${esc(x.docMenor)}</p>` : ''}
      <div class="${tarjetaDoc ? '' : 'oculto'}">${campo('soporte', x.soporte, texto('soporte', 'text', '', 'spellcheck="false" autocapitalize="characters"'), x.soporteAyuda)}</div>
      ${campo('pais', x.residencia, `<select id="pais" name="pais" autocomplete="country">${opcionesPaises(borrador.pais)}</select>`)}
      ${campo('direccion', x.direccion, texto('direccion', 'text', 'street-address'), x.direccionAyuda)}
      <div class="${esp ? '' : 'oculto'}">${campo('codigo_municipio', x.municipio,
        `<input id="buscar_municipio" name="buscar_municipio" type="text" autocomplete="off" spellcheck="false" maxlength="${LARGOS.buscar_municipio}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="resultados" placeholder="${esc(x.buscaMunicipio)}" value="${esc(borrador.nombre_municipio || '')}">
         <div id="resultados"></div>`, undefined, 'buscar_municipio')}</div>
      <div class="${esp ? 'oculto' : ''}">${campo('localidad', x.localidad, texto('localidad', 'text', 'address-level2'))}</div>
      ${campo('codigo_postal', x.cp, texto('codigo_postal', 'text', 'postal-code', `spellcheck="false"${esp ? ' inputmode="numeric"' : ''}`), esp || !borrador.pais ? '' : x.cpAyuda)}
      <p class="suave contacto">${esc(x.contactoAyuda)}</p>
      <div class="fila">
        ${campo('telefono', x.telefono, texto('telefono', 'tel', 'tel', 'spellcheck="false"'))}
        ${campo('correo', x.correo, texto('correo', 'email', 'email', 'spellcheck="false" autocapitalize="none"'))}
      </div>
      <div class="${adulto || menor ? '' : 'oculto'}">${campo('parentesco', adulto ? x.parentesco : x.parentescoMenor,
        `<select id="parentesco" name="parentesco" autocomplete="off"><option value="">${esc(adulto ? x.ninguno : x.ningunoMenor)}</option>${Object.entries(opcionesParentesco).map(([c, e]) =>
          `<option value="${c}"${borrador.parentesco === c ? ' selected' : ''}>${esc(e)}</option>`).join('')}</select>`)}</div>
      <div id="error-general" class="error oculto" role="alert"></div>
      <button class="principal" id="enviar" type="submit">${esc(x.guardar)}</button>
    </form>
    ${avisoLegal()}`;

  // Repintado mientras se guarda (idioma, país…): el botón sigue parado.
  if (guardando === codigo) {
    const enviar = document.getElementById('enviar');
    enviar.disabled = true; enviar.textContent = x.guardando;
  }
  const form = document.getElementById('formulario');
  form.addEventListener('input', (e) => {
    const id = e.target.id;
    sinGuardar = true;
    if (id && id !== 'buscar_municipio') borrador[id] = e.target.value;
    // El aviso del documento del menor, solo mientras no lo ha escrito.
    const avisoDocumento = document.getElementById('aviso-documento');
    if (id === 'documento' && avisoDocumento) {
      avisoDocumento.classList.toggle('oculto', !sinDocumento());
    }
  });
  form.addEventListener('change', (e) => {
    const id = e.target.id;
    if (id === 'nacionalidad' && !document.getElementById('pais').value) {
      // El país de residencia suele ser el de la nacionalidad.
      document.getElementById('pais').value = e.target.value;
      recordarYPintar();
    }
    if (id === 'pais' || id === 'tipo_documento' || id === 'fecha_nacimiento') recordarYPintar();
  });
  const buscar = document.getElementById('buscar_municipio');
  buscar.addEventListener('input', () => {
    borrador.codigo_municipio = '';
    borrador.nombre_municipio = buscar.value;
    mostrarMunicipios(buscar.value);
  });
  if (borrador.codigo_municipio) mostrarElegido();
  form.addEventListener('submit', (e) => { e.preventDefault(); guardar(); });
}

// Aún no ha escrito el número de documento.
function sinDocumento() {
  return !(borrador.documento || '').trim();
}

function recordarYPintar() {
  // Guarda lo escrito antes de volver a pintar (cambia lo que se pregunta).
  document.querySelectorAll('#formulario input, #formulario select').forEach((c) => {
    if (c.id && c.id !== 'buscar_municipio') borrador[c.id] = c.value;
  });
  const y = window.scrollY;
  pintar();
  window.scrollTo(0, y);
}

async function mostrarMunicipios(textoBuscado) {
  const caja = document.getElementById('resultados');
  const buscar = document.getElementById('buscar_municipio');
  const q = normal(textoBuscado.trim());
  if (q.length < 2) { caja.innerHTML = ''; buscar.setAttribute('aria-expanded', 'false'); return; }
  if (!municipios) {
    try { municipios = await (await fetch('huesped-municipios.json')).json(); } catch (e) { return; }
  }
  const empiezan = [], contienen = [];
  for (const m of municipios) {
    const n = normal(m[1]);
    if (n.startsWith(q)) empiezan.push(m); else if (n.includes(q)) contienen.push(m);
    if (empiezan.length >= 8) break;
  }
  const lista = [...empiezan, ...contienen].slice(0, 8);
  caja.innerHTML = lista.length ? `<div class="resultados" role="listbox">${lista.map((m) =>
    `<button type="button" role="option" data-codigo="${esc(m[0])}" data-nombre="${esc(m[1])}">${esc(m[1])} <span class="suave">(${esc(m[2])})</span></button>`).join('')}</div>` : '';
  buscar.setAttribute('aria-expanded', lista.length ? 'true' : 'false');
  caja.querySelectorAll('button').forEach((b) => b.onclick = () => {
    borrador.codigo_municipio = b.dataset.codigo;
    borrador.nombre_municipio = b.dataset.nombre;
    buscar.value = b.dataset.nombre;
    caja.innerHTML = '';
    buscar.setAttribute('aria-expanded', 'false');
    mostrarElegido();
    // Elegido de la lista: se quita el aviso de «Elige el municipio» si lo había.
    const campoMunicipio = buscar.closest('.campo');
    campoMunicipio.classList.remove('campo-error');
    campoMunicipio.querySelector('.error').classList.add('oculto');
    buscar.removeAttribute('aria-invalid');
    buscar.focus();
  });
}

function mostrarElegido() {
  document.getElementById('resultados').innerHTML = `<div class="elegido" role="status"><span aria-hidden="true">✓ </span>${esc(borrador.nombre_municipio)}</div>`;
}

function validar() {
  const x = t(), b = borrador, errores = {};
  const vacio = (k) => !String(b[k] || '').trim();
  for (const k of ['nombre', 'apellido1', 'fecha_nacimiento', 'sexo', 'nacionalidad', 'pais', 'direccion', 'codigo_postal']) {
    if (vacio(k)) errores[k] = x.obligatorio;
  }
  if (!vacio('fecha_nacimiento') && (isNaN(fecha(b.fecha_nacimiento)) || b.fecha_nacimiento > estado.entrada)) errores.fecha_nacimiento = x.fechaMal;
  // SES pide el documento a los mayores de edad (Instrucciones de «Alta
  // masiva» v1.1.1, ap. 3); antes del 6/11 se pedía desde los 14.
  const mayor18 = !vacio('fecha_nacimiento') && !errores.fecha_nacimiento && edad(b.fecha_nacimiento, estado.entrada) >= 18;
  // Con número de documento, a cualquier edad, hace falta el tipo y, si es
  // DNI o NIE, el soporte (como guardar_viajero_enlace y la app).
  // Solo puntos o guiones no es un número (17/12).
  const conNumero = String(b.documento || '').replace(/[\s.-]/g, '') !== '';
  if ((mayor18 || conNumero) && vacio('tipo_documento')) errores.tipo_documento = x.obligatorio;
  if (mayor18 && !conNumero) errores.documento = x.obligatorio;
  // Los topes de SES (6/11): lo que no cabe, la sede lo rechaza.
  if (conNumero && b.documento.replace(/[\s.-]/g, '').length > 15) {
    errores.documento = x.largo(15);
  } else if (conNumero && !documentoValido(b.tipo_documento, b.documento)) {
    errores.documento = b.tipo_documento === 'pasaporte' ? x.pasaporteMal : x.docMal;
  }
  if ((b.tipo_documento === 'dni' || b.tipo_documento === 'nie') && (mayor18 || conNumero) && vacio('soporte')) {
    errores.soporte = x.obligatorio;
  } else if ((b.tipo_documento === 'dni' || b.tipo_documento === 'nie') && String(b.soporte || '').replace(/\s/g, '').length > 9) {
    errores.soporte = x.largo(9);
  }
  for (const [k, n] of [['nombre', 50], ['apellido1', 50], ['apellido2', 50], ['direccion', 180], ['localidad', 100]]) {
    if (!errores[k] && String(b[k] || '').trim().length > n) errores[k] = x.largo(n);
  }
  // El teléfono, como la base de datos: solo números, espacios, +, (), . y -,
  // de 6 a 15 cifras (6/11).
  if (!vacio('telefono') && cifrasTelefono(b.telefono) > 15) errores.telefono = x.telefonoLargo;
  else if (!vacio('telefono') && (!/^[0-9+ ().-]{6,25}$/.test(b.telefono.trim()) || cifrasTelefono(b.telefono) < 6
    || cifrasTelefono(b.telefono.replace(/\(\s*0\s*\)/g, '')) < 6)) errores.telefono = x.telefonoMal;
  // En España, 5 cifras (como la base de datos).
  if (!errores.codigo_postal && b.pais === 'ESP' && !/^\d{5}$/.test(String(b.codigo_postal || '').trim())) errores.codigo_postal = x.cpMal;
  // Fuera de España, la misma regla que la base de datos (28/11).
  else if (!errores.codigo_postal && b.pais && b.pais !== 'ESP' && !/^[0-9A-Za-z][0-9A-Za-z -]{1,9}$/.test(String(b.codigo_postal || '').trim().replace(/\s+/g, ' '))) errores.codigo_postal = x.cpFuera;
  if (b.tipo_documento === 'dni' && vacio('apellido2')) errores.apellido2 = x.obligatorio;
  if (b.pais === 'ESP' && !/^\d{5}$/.test(b.codigo_municipio || '')) errores.codigo_municipio = x.municipioElige;
  if (b.pais && b.pais !== 'ESP' && vacio('localidad')) errores.localidad = x.obligatorio;
  if (vacio('telefono') && vacio('correo')) { errores.telefono = x.contactoAyuda; }
  // La forma que admite SES: «algo@dominio.algo» (como la app y la base).
  if (!vacio('correo') && !/^[^@\s]+@[^@\s.][^@\s]*\.[^@\s]+$/.test(b.correo.trim())) errores.correo = x.correoMal;
  return errores;
}

function ensenarErrores(errores) {
  document.querySelectorAll('.campo').forEach((c) => {
    const e = errores[c.dataset.campo];
    const caja = c.querySelector('.error');
    const control = c.querySelector('input, select');
    c.classList.toggle('campo-error', !!e);
    caja.textContent = e || '';
    caja.classList.toggle('oculto', !e);
    if (control) {
      if (e) {
        control.setAttribute('aria-invalid', 'true');
        control.setAttribute('aria-describedby', caja.id);
      } else {
        control.removeAttribute('aria-invalid');
        control.removeAttribute('aria-describedby');
      }
    }
  });
  const primero = document.querySelector('.campo-error');
  if (primero) {
    primero.scrollIntoView({ behavior: menosMovimiento() ? 'auto' : 'smooth', block: 'center' });
    const control = primero.querySelector('input, select');
    if (control) control.focus({ preventScroll: true });
  }
}

async function guardar() {
  // Con un envío en curso no sale otro: un menor sin documento se apuntaría dos veces.
  if (guardando === codigo) return;
  const x = t();
  document.querySelectorAll('#formulario input, #formulario select').forEach((c) => {
    if (c.id && c.id !== 'buscar_municipio') borrador[c.id] = c.value;
  });
  const errores = validar();
  const general = document.getElementById('error-general');
  if (Object.keys(errores).length) {
    ensenarErrores(errores);
    general.textContent = x.revisa; general.classList.remove('oculto');
    return;
  }
  ensenarErrores({});
  general.classList.add('oculto');
  const boton = document.getElementById('enviar');
  boton.disabled = true; boton.textContent = x.guardando;
  // Si mientras tanto se abre otro enlace, esta respuesta ya no se pinta.
  const enlace = codigo;
  guardando = enlace;
  try {
    const viajero = {};
    for (const k of ['nombre', 'apellido1', 'apellido2', 'tipo_documento', 'documento', 'soporte', 'nacionalidad',
      'fecha_nacimiento', 'sexo', 'direccion', 'localidad', 'codigo_postal', 'pais', 'telefono', 'correo', 'parentesco']) {
      viajero[k] = String(borrador[k] || '').trim();
    }
    viajero.documento = viajero.documento.toUpperCase().replace(/[\s.-]/g, '');
    // El soporte solo va con DNI o NIE (si se cambió de documento, no se manda).
    viajero.soporte = viajero.tipo_documento === 'dni' || viajero.tipo_documento === 'nie'
      ? viajero.soporte.toUpperCase().replace(/\s/g, '') : '';
    if (viajero.pais === 'ESP') { viajero.codigo_municipio = borrador.codigo_municipio; viajero.localidad = borrador.nombre_municipio || ''; }
    // Solo lo de su lista: el adulto, lo que es del menor; el menor, lo que
    // es del adulto (lo de la otra lista sería ponerlo al revés).
    const lista = edad(viajero.fecha_nacimiento, estado.entrada) >= 18 ? x.parentescos : x.parentescosMenor;
    if (!Object.prototype.hasOwnProperty.call(lista, viajero.parentesco)) viajero.parentesco = '';
    const r = await llamar('guardar', viajero);
    const respuesta = await r.json().catch(() => ({}));
    if (enlace !== codigo) return;
    if (r.status === 404) { pintarMensaje(x.enlaceMalo); return; }
    if (r.status === 409) { pintarMensaje(x.sinResponsable); return; }
    if (!r.ok) {
      // La caja de ahora: cambiar de idioma pinta un formulario nuevo. Con t():
      // el aviso sale en el idioma que se ve.
      const caja = document.getElementById('error-general');
      if (caja) {
        const y = t();
        caja.textContent = typeof respuesta.mensaje === 'string' ? `${y.error} ${textoRegla(respuesta.mensaje)}` : y.error;
        caja.classList.remove('oculto');
      }
      return;
    }
    aviso = x.guardado(viajero.nombre);
    // El siguiente viajero suele compartir dirección y contacto.
    const comun = {};
    for (const k of ['pais', 'direccion', 'codigo_municipio', 'nombre_municipio', 'localidad', 'codigo_postal', 'telefono', 'correo', 'apellido1']) comun[k] = borrador[k];
    borrador = comun;
    sinGuardar = false;
    await cargar();
    window.scrollTo(0, 0);
  } catch (e) {
    if (enlace !== codigo) return;
    const caja = document.getElementById('error-general');
    if (caja) { caja.textContent = t().sinRed; caja.classList.remove('oculto'); }
  } finally {
    if (guardando === enlace) guardando = null;
    const b = enlace === codigo ? document.getElementById('enviar') : null;
    // Con t(): el idioma pudo cambiar mientras se guardaba.
    if (b) { b.disabled = false; b.textContent = t().guardar; }
  }
}

document.getElementById('idioma').onclick = () => {
  idioma = idioma === 'es' ? 'en' : 'es';
  try { sessionStorage.setItem('idioma', idioma); } catch (e) { /* sin almacenamiento */ }
  if (estado) recordarYPintar(); else cargar();
};
// Avisa antes de cerrar o recargar con datos sin enviar.
window.addEventListener('beforeunload', (e) => {
  if (!sinGuardar) return;
  e.preventDefault();
  e.returnValue = '';
});
// Otro enlace es otra reserva: se empieza de cero sin recargar la página.
window.addEventListener('hashchange', () => {
  codigo = leerCodigo();
  estado = null; borrador = {}; aviso = ''; sinGuardar = false; guardando = null;
  cargar();
});
cargar();
