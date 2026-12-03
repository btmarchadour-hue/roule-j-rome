export interface WindPlanBReading {
  sourceName: string;
  speedKts: number | null;
  gustKts: number | null;
  dirDeg: number | null;
  dirCardinal: string;
  timeLabel: string;
  obsIso: string;
}

export interface WindPlanBSeriesPoint {
  t: number;
  speedKts: number;
  gustKts: number | null;
  dirDeg: number | null;
  dirCardinal: string;
}

export interface WindPlanBData {
  date: string;
  isToday: boolean;
  fetchedAt: string;
  current: WindPlanBReading | null;
  series: WindPlanBSeriesPoint[];
}

const COMPASS_16_FR = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSO',
  'SO',
  'OSO',
  'O',
  'ONO',
  'NO',
  'NNO',
];

function degToCardinalFr(deg: number | null | undefined): string {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return '';
  const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return COMPASS_16_FR[idx];
}

function getParisToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find(p => p.type === 'year')?.value || '2026';
  const m = parts.find(p => p.type === 'month')?.value || '01';
  const d = parts.find(p => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

function formatParisHHMM(ms: number): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

function parisDateTimeToMs(dateStr: string, hhmm: string): number | null {
  const dm = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const tm = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!dm || !tm) return null;
  const approxUtc = Date.UTC(
    Number(dm[1]),
    Number(dm[2]) - 1,
    Number(dm[3]),
    Number(tm[1]),
    Number(tm[2]),
    0
  );
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(approxUtc));
  const parisAsUtc = Date.UTC(
    Number(parts.find(p => p.type === 'year')?.value),
    Number(parts.find(p => p.type === 'month')?.value) - 1,
    Number(parts.find(p => p.type === 'day')?.value),
    Number(parts.find(p => p.type === 'hour')?.value) % 24,
    Number(parts.find(p => p.type === 'minute')?.value),
    0
  );
  return approxUtc - (parisAsUtc - approxUtc);
}

/**
 * Plan B Vent simplifié : modèle Météo-France AROME HD 1,3 km calé directement sur la plage de Lestrevet / Pentrez.
 * Compatible 100 % navigateur (CORS *) aussi bien en local que sur GitHub Pages.
 */
export async function fetchWindPlanB(dateStr: string): Promise<WindPlanBData> {
  const parisToday = getParisToday();
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : parisToday;
  const isToday = targetDate === parisToday;
  const nowMs = Date.now();

  const aromeUrl = `https://api.open-meteo.com/v1/meteofrance?latitude=48.203&longitude=-4.290&current=wind_speed_10m,wind_gusts_10m,wind_direction_10m&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m&wind_speed_unit=kn&timezone=Europe%2FParis&start_date=${encodeURIComponent(
    targetDate
  )}&end_date=${encodeURIComponent(targetDate)}`;

  const res = await fetch(aromeUrl, { mode: 'cors', credentials: 'omit' });
  if (!res.ok) {
    throw new Error(`AROME HD HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    current?: {
      time?: string;
      wind_speed_10m?: number;
      wind_gusts_10m?: number;
      wind_direction_10m?: number;
    };
    hourly?: {
      time?: string[];
      wind_speed_10m?: Array<number | null>;
      wind_gusts_10m?: Array<number | null>;
      wind_direction_10m?: Array<number | null>;
    };
  };

  const series: WindPlanBSeriesPoint[] = [];
  if (json.hourly?.time && json.hourly.wind_speed_10m) {
    for (let i = 0; i < json.hourly.time.length; i++) {
      const isoLocal = json.hourly.time[i];
      const spd = json.hourly.wind_speed_10m[i];
      if (!isoLocal || typeof spd !== 'number') continue;
      const ms = parisDateTimeToMs(isoLocal.slice(0, 10), isoLocal.slice(11, 16));
      if (ms == null) continue;
      const gst = json.hourly.wind_gusts_10m?.[i];
      const degRaw = json.hourly.wind_direction_10m?.[i];
      const dirDeg = typeof degRaw === 'number' ? Math.round(degRaw) : null;
      series.push({
        t: ms,
        speedKts: Math.round(spd),
        gustKts: typeof gst === 'number' ? Math.round(gst) : null,
        dirDeg,
        dirCardinal: degToCardinalFr(dirDeg),
      });
    }
  }

  let current: WindPlanBReading | null = null;
  if (isToday && json.current && typeof json.current.wind_speed_10m === 'number') {
    const dirDeg =
      typeof json.current.wind_direction_10m === 'number'
        ? Math.round(json.current.wind_direction_10m)
        : null;
    const curMs =
      json.current.time && json.current.time.length >= 16
        ? parisDateTimeToMs(json.current.time.slice(0, 10), json.current.time.slice(11, 16)) ?? nowMs
        : nowMs;
    current = {
      sourceName: 'AROME HD 1,3 km · Lestrevet / Pentrez (Météo-France)',
      speedKts: Math.round(json.current.wind_speed_10m),
      gustKts:
        typeof json.current.wind_gusts_10m === 'number'
          ? Math.round(json.current.wind_gusts_10m)
          : null,
      dirDeg,
      dirCardinal: degToCardinalFr(dirDeg),
      timeLabel: formatParisHHMM(curMs),
      obsIso: new Date(curMs).toISOString(),
    };
  } else if (series.length > 0) {
    // Pour une date passée ou future, prendre le milieu d'après-midi ou le point le plus proche
    const refPoint =
      series.find(p => formatParisHHMM(p.t).startsWith('14:')) ||
      series[Math.floor(series.length / 2)];
    current = {
      sourceName: 'AROME HD 1,3 km · Lestrevet / Pentrez (Météo-France)',
      speedKts: refPoint.speedKts,
      gustKts: refPoint.gustKts,
      dirDeg: refPoint.dirDeg,
      dirCardinal: refPoint.dirCardinal,
      timeLabel: formatParisHHMM(refPoint.t),
      obsIso: new Date(refPoint.t).toISOString(),
    };
  }

  return {
    date: targetDate,
    isToday,
    fetchedAt: new Date().toISOString(),
    current,
    series,
  };
}
