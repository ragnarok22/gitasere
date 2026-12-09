export const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

export const WEEKDAYS = [
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
  'domingo',
] as const;

export const weekdayName = (weekday: number): string => WEEKDAYS[weekday] ?? '';

/** `lunes` stays as is in the plural; only Saturday and Sunday take an `s`. */
export const weekdayPlural = (weekday: number): string =>
  `${weekdayName(weekday)}${weekday > 4 ? 's' : ''}`;

export const formatNumber = (value: number): string =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export const monthName = (month: number): string => MONTHS[month - 1] ?? '';

/** `2026-03-14` → `14 de marzo`. */
export const formatDay = (date: string): string =>
  `${Number(date.slice(8, 10))} de ${monthName(Number(date.slice(5, 7)))}`;

export const plural = (count: number, one: string, many: string): string =>
  `${formatNumber(count)} ${count === 1 ? one : many}`;

export const cardFileName = (username: string, year: number): string =>
  `gitasere-carnet-${username}-${year}.png`;

export const videoFileName = (username: string, year: number): string =>
  `gitasere-${username}-${year}.mp4`;
