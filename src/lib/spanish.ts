const UNITS = [
  "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
  "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho",
  "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco",
  "veintiséis", "veintisiete", "veintiocho", "veintinueve",
];
const TENS = ["", "", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const HUNDREDS = [
  "", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos",
  "setecientos", "ochocientos", "novecientos",
];
const HOUR_WORDS = ["doce", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"];
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre",
  "octubre", "noviembre", "diciembre",
];

function below100(n: number): string {
  if (n < 30) return UNITS[n];
  const t = Math.floor(n / 10);
  const u = n % 10;
  return u ? `${TENS[t]} y ${UNITS[u]}` : TENS[t];
}

function below1000(n: number): string {
  if (n === 100) return "cien";
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (!h) return below100(r);
  const head = HUNDREDS[h];
  return r ? `${head} ${below100(r)}` : head;
}

/** يحوّل عدداً (0 – 9999) إلى كلمات إسبانية */
export function numberToSpanish(n: number): string {
  const v = Math.max(0, Math.min(9999, Math.floor(n)));
  if (v < 1000) return below1000(v);
  const th = Math.floor(v / 1000);
  const r = v % 1000;
  const head = th === 1 ? "mil" : `${below1000(th)} mil`;
  return r ? `${head} ${below1000(r)}` : head;
}

/** الساعة بالإسبانية، مثل: Son las tres y media. */
export function timeInSpanish(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const next = h12 === 12 ? 1 : h12 + 1;
  const base = h12 === 1 ? "Es la una" : `Son las ${HOUR_WORDS[h12]}`;
  if (m === 0) return `${base} en punto.`;
  if (m === 15) return `${base} y cuarto.`;
  if (m === 30) return `${base} y media.`;
  if (m === 45) return `Son las ${HOUR_WORDS[next]} menos cuarto.`;
  return `${base} y ${numberToSpanish(m)}.`;
}

/** التاريخ بالإسبانية، مثل: Hoy es jueves, tres de diciembre de dos mil veintiséis. */
export function dateInSpanish(d: Date): string {
  return `Hoy es ${WEEKDAYS[d.getDay()]}, ${numberToSpanish(d.getDate())} de ${MONTHS[d.getMonth()]} de ${numberToSpanish(d.getFullYear())}.`;
}
