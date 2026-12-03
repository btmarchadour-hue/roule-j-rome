export interface AppSettings {
  sdur: number;
  gs: number;
  gw: number;
  s0: string;
  s1: string;
  pre: number;
  post: number;
  rnd: number;
  xon: boolean;
  xtol: number;
  xpl: 'fin' | 'debut';
  xplCustomized?: boolean;
  cap: number;
  all: boolean;
  cmax: number;
  pcor: boolean;
  L: number;
  mg: number;
  lum: number;
  lmg: number;
  h0: number;
  h1: number;
  les: boolean;
  vmin: number;
  vmax: number;
  gmax: number;
  fmin: number;
  fminCustomized?: boolean;
  calculationMode?: 'theorique' | 'reel';
  empiricalOffsetCm?: number;
  customNonPublishReasons?: string[];
}

export interface TidePoint {
  t: number;
  h: number;
  hd: number;
  pm: number;
  adj?: number;
}

export interface WindPoint {
  t: number;
  v: number;
  g: number | null;
  a: number;
  s: 'A' | 'G';
  p: number | null;
  tp: number | null;
  ap: number | null;
  pr: number | null;
  wc: number | null;
  cc?: number | null;
  rh?: number | null;
  pop?: number | null;
  // Données enrichies Houle & Luminosité (modèle Windguru)
  ccl?: number | null; // Nuages bas (%)
  ccm?: number | null; // Nuages moyens (%)
  cch?: number | null; // Nuages hauts (%)
  rad?: number | null; // Rayonnement solaire instantané / luminosité (W/m²)
  uv?: number | null;  // Indice UV
  wvh?: number | null; // Hauteur de houle / vagues (m)
  wvp?: number | null; // Période de houle (s)
  wvd?: number | null; // Direction de la houle (degrés)
}

export interface WindStat {
  lo: number;
  hi: number;
  g: number;
  src: 'A' | 'G';
  dir: number;
}

export interface SessionItem {
  a: number;
  b: number;
  opt: boolean;
  isCustom?: boolean;
  isAdapted?: boolean;
  isUnchangedTide?: boolean;
  customTitle?: string;
  ok: boolean | null;
  st: WindStat | null;
  txt: string;
  over: number;
  lim: string;
  side: string;
  past: boolean;
}

export interface DayPlan {
  full: [number, number][];
  extra: [number, number, string, number, string][];
}

export interface CustomSlot {
  id: string;
  start: string; // e.g. "14:00"
  end: string;   // e.g. "15:00"
  title: string;
  places: number;
  isAdapted?: boolean;
}

export interface CustomDaySlotsConfig {
  replaceDefault: boolean;
  slots: CustomSlot[];
}

export type CustomSlotsMap = Record<string, CustomDaySlotsConfig>;

export interface DayFocusData {
  ds: string;
  y: number;
  m: number;
  d: number;
  list: SessionItem[];
  live: SessionItem[];
  k: 'g' | 'o' | 'r' | 'x';
  why: string;
  glob: boolean;
  hasW: boolean;
  rng: string;
  pl: DayPlan;
}

export const MAX_CHARS_PER_INSTRUCTOR = 12;

export interface ValidationItem {
  k: string;
  s: string;
  e: string;
  opt: boolean;
  over: number;
  lim: string;
  customTitle?: string;
  status?: 'valid' | 'rejected';
  rejectReason?: string;
  assignedPilot?: string; // Nom du moniteur diplômé (Jérôme)
  instructor?: string;    // Moniteur diplômé encadrant responsable (Jérôme)
  secondaryInstructor?: string; // 2e moniteur si créneau doublé en été (ex: Youenn, Katleen)
  secondaryQualification?: 'CQP' | 'DE_BPJEPS'; // Qualification du 2e moniteur (CQP = 8 chars max, DE/BPJEPS = 12)
  secondaryMaxChars?: number;   // Capacité additionnelle apportée par le 2e moniteur (+8 CQP, +12 diplômé)
  secondaryActualEnd?: string;  // Horaire de fin souple pour le 2e groupe (Q2 opt_a)
  secondaryFormula?: string;    // Formule/note optionnelle pour le 2e groupe (ex: Perfectionnement)
  pilotsCount?: number;   // Nombre de participants / personnes (1 mono = 1, 1 bi = 2)
  // --- Dissociation Cycle 1 (Offre commerciale) & Cycle 2 (Pilotage terrain) ---
  cycle1Status?: 'published' | 'not_published' | 'excluded' | 'closed_no_bookings';
  nonPublishReason?: string;
  publishedStart?: string; // Horaire Cycle 1 figé à l'ouverture commerciale
  publishedEnd?: string;
  cycle2Status?: 'awaiting_booking' | 'confirmed' | 'shifted' | 'merged' | 'cancelled_weather' | 'realized';
  actualStart?: string;    // Horaire Cycle 2 ajusté si décalé
  actualEnd?: string;
  shiftMinutes?: number;
  mergedIntoKey?: string;
  mergedLabel?: string;
  charsCount?: number;     // Nombre de chars engagés (Mono + Bi, max 12 chars / moniteur)
  monoCount?: number;
  biCount?: number;
  rescheduledChars?: number;
  lostChars?: number;
}

export interface ValidationDayRecord {
  sig: string;
  ts: number;
  k: 'g' | 'o' | 'r' | 'x';
  items: ValidationItem[];
  cycle1PublishedAt?: number;
}

export type ValidationsMap = Record<string, ValidationDayRecord>;

export interface DayRowData {
  ds: string;
  w: string;
  coef: number | undefined;
  tides: string[];
  pl: string[];
  vent: string[];
  lvl: number;
  ext: string[];
  ses: string[];
  all: boolean;
  lev: string;
  cou: string;
  lum: string;
  lr: string;
  ls: string;
  ph: string;
}

// -----------------------------------------------------------------------------
// MODULE STATISTIQUES & OBSERVATOIRE DES ÉCARTS TERRAIN (LESTREVET)
// -----------------------------------------------------------------------------

export type CancellationReason =
  | 'wind_low'         // Vent insuffisant (< 8 nds)
  | 'wind_high'        // Vent trop fort ou rafales (> 25/35 nds)
  | 'wind_dir'         // Déventé / mauvais secteur (vent de terre)
  | 'no_clients'       // Manque d'inscrits / réservations nulles
  | 'beach_state'      // État de la plage (bâches profondes, cailloux, sable mou)
  | 'weather_extreme'  // Orage / pluie battante / submersion
  | 'instructor'       // Indisponibilité moniteur / matériel
  | 'other';           // Autre motif

export interface SlotObservation {
  id: string;
  ds: string;                  // Date YYYY-MM-DD
  slotKey: string;             // Identifiant du créneau (ex: "s0", "custom-1")
  slotStart: string;           // "10:30"
  slotEnd: string;             // "11:30"
  isCustom?: boolean;
  customTitle?: string;
  status: 'realized' | 'cancelled';
  cancellationReason?: CancellationReason;
  cancellationNote?: string;
  // Écarts mesurés vs théorie
  actualPassableTime?: string; // Heure réelle d'accès effectif au sable (ex: "10:15")
  timeDeltaMin?: number;        // Différence en minutes (- = accessible plus tôt, + = retard)
  actualWaterHeight?: number;   // Hauteur d'eau constatée (m)
  waterDeltaCm?: number;        // Surcote ou sous-cote constatée (cm, ex: +20 cm)
  // Paramètres environnementaux réels au moment de la séance
  observedPressure?: number;    // Pression atmosphérique réelle (hPa)
  observedWindKts?: number;     // Vent moyen réel (nds)
  observedGustKts?: number;     // Rafales réelles (nds)
  observedWindDir?: string;     // Secteur réel (ex: "O", "SO", "ONO")
  observedWaveH?: number;       // Hauteur de houle réelle (m)
  observedWavePeriod?: number;  // Période de houle (s)
  tideCoef?: number;            // Coefficient de marée SHOM du jour (ex: 60)
  tideCycleLabel?: string;      // Position dans le cycle de marée au début du créneau (ex: "BM + 1h45")
  beachCondition?: 'dur' | 'mou' | 'baches_faibles' | 'baches_fortes';
  // Bilan chars & participants (Séances réalisées ou annulées avec inscrits)
  charsCount?: number;                  // Nombre total de chars (Mono + Bi, max 12 / moniteur)
  participantsCount?: number;           // Personnes/pilotes ayant roulé (si réalisée)
  monoCount?: number;
  biCount?: number;
  bookedCharsCount?: number;            // Chars prévus sur ce créneau (si annulée Vie 2)
  bookedParticipantsCount?: number;     // Personnes prévues sur ce créneau (si annulée)
  rescheduledCount?: number;            // Dont personnes replacées / reportées
  lostCount?: number;                   // Dont personnes définitivement perdues / remboursées
  rescheduledCharsCount?: number;       // Dont chars replacés
  lostCharsCount?: number;              // Dont chars perdus
  notes?: string;
  author?: string;
  secondaryInstructor?: string;
  updatedAt?: number;
  createdAt: number;
}

// -----------------------------------------------------------------------------
// MODULE BASE DE DONNÉES CLIENTS & CRM (ÉCOLE DE CHAR À VOILE)
// -----------------------------------------------------------------------------

export type ClientSkillLevel = 'debutant' | 'initie' | 'perfectionnement' | 'autonome';
export type ClientPreferredGear = 'monoplace' | 'biplace' | 'standart' | 'promo' | 'indifferent';

export interface ClientBookingHistoryItem {
  date: string;
  slotTime: string;
  formula?: string;
  chars?: string;
  payment?: string;
  status: 'valid' | 'pending' | 'signed';
}

export interface ClientProfile {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  city?: string;
  postalCode?: string;
  level?: ClientSkillLevel;
  preferredGear?: ClientPreferredGear;
  totalSessions: number;
  lastSessionDate?: string;
  totalSpent?: number;
  hasGiftVoucher?: boolean;
  giftVoucherBalance?: number;
  notes?: string;
  tags?: string[];
  author?: string;
  createdAt: number;
  updatedAt: number;
}

// -----------------------------------------------------------------------------
// MODULE GESTION DES PROFILS & UTILISATEURS (AUTHENTIFICATION INDIVIDUELLE)
// -----------------------------------------------------------------------------

export type UserRole = 'admin' | 'moniteur';

export interface AppUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  passwordHash: string;
  isReadOnly: boolean;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
  lastLoginAt?: number;
}

export interface ActiveUserSession {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  isReadOnly: boolean;
  loginTime: number;
}

// -----------------------------------------------------------------------------
// MODULE 7 : ESPACE D'ÉCHANGE BEN ↔ JÉRÔME (CARNET DE LIAISON PARTAGÉ)
// -----------------------------------------------------------------------------

export type TeamNoteCategory = 'terrain' | 'technique' | 'organisation' | 'autre';

export interface TeamNote {
  id: string;
  author: string; // 'Jérôme' | 'Benoît'
  authorUid?: string;
  authorEmail?: string;
  category: TeamNoteCategory;
  content: string;
  createdAt: number;
  isResolved?: boolean;
  resolvedAt?: number;
  resolvedBy?: string;
}

export interface ExchangeMember {
  email: string;
  displayName: 'Jérôme' | 'Benoît';
  addedBy: string;
  addedAt: number;
}

// -----------------------------------------------------------------------------
// MODULE ÉTALONNAGE GPS LIMITE BASSE DE ROULAGE (OBSERVATOIRE HYDRODYNAMIQUE)
// -----------------------------------------------------------------------------

export interface GpsWaterlineLog {
  id: string;                  // Identifiant unique (ex: "gps-1794246800000")
  timestamp: number;           // Millisecondes UTC au moment du clic
  dateStr: string;             // YYYY-MM-DD
  timeStr: string;             // HH:MM (ex: "14:27")
  author: string;              // "Jérôme" | "Benoît"

  // Coordonnées GPS réelles du smartphone
  latitude: number;            // Ex: 48.18731
  longitude: number;           // Ex: -4.37542
  altitude?: number | null;    // Altitude en mètres si disponible
  accuracyM: number;           // Précision en mètres (ex: 3.5 m)
  accuracyQuality: 'high' | 'medium' | 'low'; // high (<= 5m), medium (6-15m), low (> 15m)

  // Météo instantanée capturée au moment du relevé
  weatherSnapshot: {
    windSpeedKts: number;      // Vitesse vent moyen (nds)
    windGustKts: number;       // Rafales (nds)
    windDirectionDeg: number;  // Direction en degrés (0-360)
    windDirectionComp: string; // Direction boussole (ex: "OSO")
    pressureHpa: number;       // Pression atmosphérique (hPa)
    waveHeightM?: number;      // Hauteur de houle (m)
    wavePeriodS?: number;      // Période de houle (s)
  };

  // Modèles hydrodynamiques & cycle de marée à cet instant T
  theoreticalWaterHeightM: number; // Modèle SHOM pur sans correction barométrique/vent (m)
  correctedWaterHeightM: number;   // Modèle corrigé école (avec surcote barométrique +1cm/hPa et vent) (m)
  schoolThresholdM: number;        // Seuil de roulage de l'école (ex: 4.50 m)
  tideCoef?: number;               // Coefficient de marée du jour (SHOM, ex: 60)
  tideCycleLabel?: string;         // Position dans le cycle (ex: "BM + 1h45" ou "HM + 2h10")
  tideDirection?: 'montante' | 'descendante'; // Sens du flux (BM+ = montante, HM+ = descendante)
  tideMinutesSinceExtreme?: number; // Minutes écoulées depuis la dernière BM ou HM

  // Écarts mesurés vs modèles
  rawSurcoteCm: number;            // Surcote constatée vs modèle brut SHOM (cm)
  correctedSurcoteCm: number;      // Écart résiduel vs modèle corrigé école (cm)

  // Mesures géométriques calculées par rapport au Cadre Terrain (Dune + Gauche/Droite)
  measuredWidthFromDuneM?: number;   // Largeur plage mesurée depuis la ligne de dune jusqu'à l'eau (m)
  usableWidthM?: number;             // Largeur exploitable utile (après déduction bande haute sable mou du jour)
  upperSoftMarginM?: number;         // Limite haute sable mou retenue ce jour-là (m depuis la dune)
  upperLimitSource?: 'gps_high_mark' | 'manual_day' | 'prev_pm_auto' | 'fixed'; // Origine de la limite haute
  upperLimitLat?: number;            // Latitude du point GPS limite haute (si relevé laisse PM du jour)
  upperLimitLon?: number;            // Longitude du point GPS limite haute (si relevé laisse PM du jour)
  prevPmHeightM?: number;            // Hauteur de la plus haute PM des 28 dernières heures (m ZH DZ)
  beachZone?: 'lestrevet' | 'lieue_de_greve' | 'pentrez'; // Classement auto 3 zones de la baie
  lateralPosFromLeftM?: number;      // Position le long de la plage depuis la borne Gauche (m)
  lateralPosPct?: number;            // Position relative 0% (Gauche) -> 100% (Droite)
  isInsideZone?: boolean;            // True si compris entre limite Gauche et limite Droite
  cadreProfileUsed?: BeachCadreProfileKey;

  // Couche Réelle consolidée (Winds-Up Spot 66, METAR LFRL/LFRQ/LFRB, Marégraphe SHOM Brest, Bouée CANDHIS)
  realWeatherSnapshot?: {
    windSpeedKts?: number;
    windGustKts?: number;
    windDirectionDeg?: number;
    windDirectionComp?: string;
    windSource?: 'windsup_spot66' | 'arome_hd' | 'metar';
    windTime?: string;
    pressureHpa?: number;
    pressureStation?: string;
    shomBrestHeightM?: number;
    waveHeightM?: number;
    wavePeriodS?: number;
    waveSource?: string;
    consolidatedAt?: number;
  };
  consolidationStatus?: 'pending_offline' | 'pending_real' | 'consolidated';
  offlineQueued?: boolean;

  // Notes de terrain
  beachState?: 'dur' | 'mou' | 'baches_faibles' | 'baches_fortes';
  note?: string;
  createdAt: number;
  updatedAt?: number;
}

export type BeachCadreProfileKey = 'jerome' | 'mairie';

export type BeachSandState = 'ferme' | 'souple_haut' | 'baches';

export interface DailyBeachSandState {
  dateStr: string;
  state: BeachSandState;
  updatedAt: number;
  updatedBy?: string;
}

export interface BeachReferencePoint {
  lat: number;
  lon: number;
  accuracyM?: number | null;
  samplesCount?: number;
  label?: string;
  source?: 'gps_calib' | 'manual';
  updatedAt?: number;
  updatedBy?: string;
}

export interface BeachCadreProfile {
  profileKey: BeachCadreProfileKey;
  name: string;
  /** Repère Zéro côté Dune : Point A (côté Gauche/Sud en regardant la mer) */
  dunePointA: BeachReferencePoint | null;
  /** Repère Zéro côté Dune : Point B (côté Droit/Nord en regardant la mer) */
  dunePointB: BeachReferencePoint | null;
  /** Limite latérale Gauche (côté Sud / Lestrevet en regardant la mer) */
  leftBoundary: BeachReferencePoint | null;
  /** Limite latérale Droite (côté Nord / Pentrez en regardant la mer) */
  rightBoundary: BeachReferencePoint | null;
  /** Anciens champs conservés optionnels pour compatibilité Firestore */
  softSandMarginMode?: 'auto_prev_pm' | 'fixed';
  softSandMarginM?: number;
  notes?: string;
  updatedAt?: number;
  updatedBy?: string;
}

export interface BeachCadreConfig {
  activeProfile: BeachCadreProfileKey;
  profiles: {
    jerome: BeachCadreProfile;
    mairie: BeachCadreProfile;
  };
  /** État du sable saisi en 1 clic sur le terrain (synchronisé Firestore) */
  sandState?: DailyBeachSandState;
  updatedAt?: number;
  updatedBy?: string;
}

export interface WindsUpObsRow {
  time: string;
  min: number | null;
  moy: number | null;
  max: number | null;
  dir: string;
  deg: number | null;
  color: string | null;
  barPct: number;
  locked: boolean;
}

export interface WindsUpSeriesPoint {
  t: number;
  y: number;
  o: string;
  color: string;
  locked: boolean;
}

export interface WindsUpMinMaxPoint {
  t: number;
  low: number;
  high: number;
}

export interface WindsUpForecastPoint {
  t: number;
  y: number;
  o: string;
}

export interface WindsUpSpotData {
  spotId: number;
  spotName: string;
  date: string;
  isToday: boolean;
  fetchedAt: string;
  isSubscriber: boolean;
  isDelayed: boolean;
  sensorOffline: boolean;
  latest: {
    speed: number | null;
    min: number | null;
    max: number | null;
    dir: string;
    deg: number | null;
    time: string;
    color: string | null;
  };
  series: {
    moy: WindsUpSeriesPoint[];
    minmax: WindsUpMinMaxPoint[];
    previs: WindsUpForecastPoint[];
  };
  rows: WindsUpObsRow[];
  sourceUrl: string;
}


