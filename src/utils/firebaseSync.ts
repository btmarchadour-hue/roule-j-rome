import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDoc,
  getDocs,
  writeBatch,
  deleteField,
} from 'firebase/firestore';
import { auth, db, ensureAuth, EXCHANGE_OWNER_EMAIL } from '../firebase';
import {
  AppSettings,
  AppUser,
  BeachCadreConfig,
  ClientProfile,
  CustomSlotsMap,
  ExchangeMember,
  GpsWaterlineLog,
  SlotObservation,
  TeamNote,
  ValidationsMap,
} from '../types';
import { DEFAULT_USERS } from './authUtils';
import { createDefaultBeachCadreConfig, saveStoredBeachCadreConfig } from './beachCadreEngine';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface AgendaBookingItem {
  id: string;
  name: string;
  phone: string;
  email?: string;
  pax?: string;
  chars: string;
  monoCount?: number;
  biCount?: number;
  peopleCount?: number;
  formula: string;
  payment: string;
  status: 'valid' | 'pending' | 'signed';
  notes: string;
  updatedBy?: string;
  updatedAt?: number;
}

// Clé de stockage local de l'identité du moniteur actif
const INSTRUCTOR_KEY = 'cv_active_instructor';

export const getActiveInstructor = (): string => {
  try {
    const saved = localStorage.getItem(INSTRUCTOR_KEY);
    if (saved && saved !== 'Bertrand' && saved !== 'bertrand') return saved;
  } catch {
    // ignore
  }
  return 'Jérôme';
};

export const setActiveInstructor = (name: string): void => {
  try {
    localStorage.setItem(INSTRUCTOR_KEY, name);
  } catch {
    // ignore
  }
};

export const notifySync = (msg: string) => {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('cv_sync_status', { detail: { msg, time: Date.now() } })
      );
    }
  } catch {
    // ignore
  }
};

/* -------------------------------------------------------------------------- */
/* 1. VALIDATIONS SYNCHRONIZATION                                             */
/* -------------------------------------------------------------------------- */
export const subscribeToValidations = (
  onData: (data: ValidationsMap) => void,
  onError?: (err: Error) => void
) => {
  const colRef = collection(db, 'validations');
  return onSnapshot(
    colRef,
    snapshot => {
      const result: ValidationsMap = {};
      snapshot.forEach(docSnap => {
        result[docSnap.id] = docSnap.data() as any;
      });
      onData(result);
      notifySync('✓ Cloud synchronisé');
    },
    error => {
      console.warn('Erreur synchro validations Firestore:', error);
      onError?.(error);
    }
  );
};

export const cleanForFirestore = <T>(obj: T): T => {
  if (obj === undefined) return null as any;
  return JSON.parse(
    JSON.stringify(obj, (_, value) => (value === undefined ? null : value))
  );
};

export const saveValidationToFirestore = async (
  dateStr: string,
  validationData: any
) => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'validations', dateStr);
    const author = getActiveInstructor();
    const payload = cleanForFirestore({
      ...validationData,
      author: validationData?.author || author,
      updatedAt: Date.now(),
    });
    await setDoc(docRef, payload);
    console.info(`✓ Validation [${dateStr}] synchronisée dans Firestore`);
    notifySync(`✓ Validation [${dateStr}] envoyée au Cloud`);
  } catch (error) {
    console.error('Erreur enregistrement validation Firestore:', error);
    notifySync(`⚠️ Erreur d'envoi [${dateStr}] au Cloud`);
    throw error;
  }
};

export const saveValidationsBatchToFirestore = async (
  entries: Array<{ dateStr: string; data: any }>
) => {
  if (entries.length === 0) return;
  try {
    await ensureAuth();
    const author = getActiveInstructor();
    const now = Date.now();
    // Découper par lots de 400 (limite Firestore batch = 500)
    for (let i = 0; i < entries.length; i += 400) {
      const chunk = entries.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const entry of chunk) {
        const docRef = doc(db, 'validations', entry.dateStr);
        const payload = cleanForFirestore({
          ...entry.data,
          author: entry.data?.author || author,
          updatedAt: now,
        });
        batch.set(docRef, payload);
      }
      await batch.commit();
    }
    notifySync(`✓ ${entries.length} journée${entries.length > 1 ? 's' : ''} Cycle 1 synchronisée${entries.length > 1 ? 's' : ''} dans le Cloud`);
  } catch (error) {
    console.error('Erreur batch validation Firestore:', error);
    notifySync('⚠️ Erreur envoi lot Cycle 1 au Cloud');
    throw error;
  }
};

export const deleteValidationFromFirestore = async (dateStr: string) => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'validations', dateStr);
    await deleteDoc(docRef);
    console.info(`✓ Validation [${dateStr}] supprimée de Firestore`);
    notifySync(`✓ Validation [${dateStr}] retirée du Cloud`);
  } catch (error) {
    console.error('Erreur suppression validation Firestore:', error);
    throw error;
  }
};

/* -------------------------------------------------------------------------- */
/* 2. CRÉNEAUX SUR MESURE (CUSTOM SLOTS)                                      */
/* -------------------------------------------------------------------------- */
export const subscribeToCustomSlots = (
  onData: (data: CustomSlotsMap) => void,
  onError?: (err: Error) => void
) => {
  const colRef = collection(db, 'custom_slots');
  return onSnapshot(
    colRef,
    snapshot => {
      const result: CustomSlotsMap = {};
      snapshot.forEach(docSnap => {
        result[docSnap.id] = docSnap.data() as any;
      });
      onData(result);
    },
    error => {
      console.warn('Erreur synchro custom_slots Firestore:', error);
      onError?.(error);
    }
  );
};

export const saveCustomSlotsToFirestore = async (
  dateStr: string,
  config: { replaceDefault: boolean; slots: any[] }
) => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'custom_slots', dateStr);
    const author = getActiveInstructor();
    const payload = cleanForFirestore({
      ...config,
      updatedBy: author,
      updatedAt: Date.now(),
    });
    await setDoc(docRef, payload);
    console.info(`✓ Créneaux sur mesure [${dateStr}] synchronisés dans Firestore`);
  } catch (error) {
    console.error('Erreur enregistrement custom slots Firestore:', error);
    throw error;
  }
};

/* -------------------------------------------------------------------------- */
/* 3. RELEVÉS TERRAIN & CALIBRATION (OBSERVATIONS)                            */
/* -------------------------------------------------------------------------- */
export const subscribeToObservations = (
  onData: (data: SlotObservation[]) => void,
  onError?: (err: Error) => void
) => {
  const colRef = collection(db, 'observations');
  return onSnapshot(
    colRef,
    snapshot => {
      const list: SlotObservation[] = [];
      snapshot.forEach(docSnap => {
        if (!docSnap.id.startsWith('sample-obs-')) {
          list.push({ id: docSnap.id, ...(docSnap.data() as any) });
        } else {
          // Supprimer automatiquement les résidus de données d'exemple fictives
          deleteDoc(docSnap.ref).catch(() => {});
        }
      });
      // Tri du plus récent au plus ancien
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      onData(list);
    },
    error => {
      console.warn('Erreur synchro observations Firestore:', error);
      onError?.(error);
    }
  );
};

export const saveObservationToFirestore = async (
  observation: SlotObservation
) => {
  try {
    await ensureAuth();
    const docId = observation.id || `${observation.ds}_${observation.slotKey}`;
    const docRef = doc(db, 'observations', docId);
    const author = getActiveInstructor();
    const payload = cleanForFirestore({
      ...observation,
      id: docId,
      author: observation.author || author,
      updatedAt: Date.now(),
      createdAt: observation.createdAt || Date.now(),
    });
    await setDoc(docRef, payload);
    console.info(`✓ Relevé terrain [${docId}] synchronisé dans Firestore`);
    notifySync('✓ REX terrain enregistré et synchronisé');
  } catch (error) {
    console.error('Erreur enregistrement observation Firestore:', error);
    notifySync('⚠️ Erreur synchro REX terrain');
    throw error;
  }
};

export const deleteObservationFromFirestore = async (obsId: string) => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'observations', obsId);
    await deleteDoc(docRef);
    console.info(`✓ Relevé terrain [${obsId}] supprimé de Firestore`);
    notifySync('🗑️ REX terrain supprimé');
  } catch (error) {
    console.error('Erreur suppression observation Firestore:', error);
    throw error;
  }
};

export const batchSaveObservationsToFirestore = async (
  observations: SlotObservation[]
): Promise<number> => {
  if (!observations || observations.length === 0) return 0;
  await ensureAuth();

  const author = getActiveInstructor();
  const BATCH_SIZE = 400; // Seuil de sécurité sous la limite Firestore de 500 opérations
  let totalSaved = 0;

  for (let i = 0; i < observations.length; i += BATCH_SIZE) {
    const chunk = observations.slice(i, i + BATCH_SIZE);
    const batch = writeBatch(db);

    for (const obs of chunk) {
      const docId = obs.id || `obs-${obs.ds}-${obs.slotKey}`;
      const docRef = doc(db, 'observations', docId);
      const payload = cleanForFirestore({
        ...obs,
        id: docId,
        author: obs.author || author,
        updatedAt: Date.now(),
        createdAt: obs.createdAt || Date.now(),
      });
      batch.set(docRef, payload, { merge: true });
    }

    await batch.commit();
    totalSaved += chunk.length;
  }

  notifySync(`✓ ${totalSaved} relevés enregistrés dans le Cloud`);
  return totalSaved;
};

/* -------------------------------------------------------------------------- */
/* 4. RÉSERVATIONS & ÉMARGEMENT CLIENTS (BOOKINGS)                            */
/* -------------------------------------------------------------------------- */
export const subscribeToBookings = (
  onData: (data: Record<string, AgendaBookingItem[]>) => void,
  onError?: (err: Error) => void
) => {
  const colRef = collection(db, 'reservations');
  return onSnapshot(
    colRef,
    snapshot => {
      const result: Record<string, AgendaBookingItem[]> = {};
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        if (data && Array.isArray(data.clients)) {
          result[docSnap.id] = data.clients;
        }
      });
      onData(result);
    },
    error => {
      console.warn('Erreur synchro réservations Firestore:', error);
      onError?.(error);
    }
  );
};

export const saveBookingToFirestore = async (
  reservationKey: string,
  clients: AgendaBookingItem[]
) => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'reservations', reservationKey);
    const author = getActiveInstructor();
    const [ds, slotKey] = reservationKey.split('_');
    const payload = cleanForFirestore({
      ds: ds || '',
      slotKey: slotKey || '',
      clients,
      updatedBy: author,
      updatedAt: Date.now(),
    });
    await setDoc(docRef, payload);
    console.info(`✓ Réservations [${reservationKey}] synchronisées dans Firestore`);
  } catch (error) {
    console.error('Erreur enregistrement réservations Firestore:', error);
    throw error;
  }
};

/* -------------------------------------------------------------------------- */
/* 5. VÉRIFICATION ET PURGE CLOUD                                            */
/* Firestore est la source de vérité absolue. Les suppressions et ajouts     */
/* sont propagés en direct par onSnapshot sans réinjection locale fantôme.   */
/* -------------------------------------------------------------------------- */
export const syncLocalDataWithFirestore = async () => {
  try {
    // Nettoyer les éventuels résidus d'échantillons fictifs dans Firestore
    const obsCol = collection(db, 'observations');
    const obsSnap = await getDocs(obsCol);
    obsSnap.forEach(d => {
      if (d.id.startsWith('sample-obs-')) {
        deleteDoc(d.ref).catch(() => {});
      }
    });

    notifySync('✓ Cloud synchronisé en direct');
  } catch (error) {
    console.warn('Note vérification Cloud:', error);
  }
};

// Alias rétrocompatible
export const seedLocalDataToFirestoreIfEmpty = syncLocalDataWithFirestore;

/* -------------------------------------------------------------------------- */
/* 6. BASE CLIENTS & CRM                                                      */
/* -------------------------------------------------------------------------- */
export const subscribeToClients = (
  onData: (data: ClientProfile[]) => void,
  onError?: (err: Error) => void
) => {
  const colRef = collection(db, 'clients');
  return onSnapshot(
    colRef,
    snapshot => {
      const list: ClientProfile[] = [];
      snapshot.forEach(docSnap => {
        list.push({ id: docSnap.id, ...(docSnap.data() as any) });
      });
      // Tri alphabétique par nom puis prénom
      list.sort((a, b) => (a.lastName || '').localeCompare(b.lastName || '', 'fr') || (a.firstName || '').localeCompare(b.firstName || '', 'fr'));
      onData(list);
    },
    error => {
      console.warn('Erreur synchro clients Firestore:', error);
      onError?.(error);
    }
  );
};

export const saveClientToFirestore = async (client: ClientProfile): Promise<string> => {
  try {
    await ensureAuth();
    const docId = client.id || `cli-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const docRef = doc(db, 'clients', docId);
    const author = getActiveInstructor();
    const payload = cleanForFirestore({
      ...client,
      id: docId,
      author: client.author || author,
      updatedAt: Date.now(),
      createdAt: client.createdAt || Date.now(),
    });
    await setDoc(docRef, payload);
    console.info(`✓ Client [${docId}] enregistré dans Firestore`);
    notifySync(`✓ Client ${client.firstName || ''} ${client.lastName} enregistré`);
    return docId;
  } catch (error) {
    console.error('Erreur enregistrement client Firestore:', error);
    throw error;
  }
};

export const deleteClientFromFirestore = async (clientId: string) => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'clients', clientId);
    await deleteDoc(docRef);
    console.info(`✓ Client [${clientId}] supprimé de Firestore`);
    notifySync(`✓ Client retiré du répertoire`);
  } catch (error) {
    console.error('Erreur suppression client Firestore:', error);
    throw error;
  }
};

export const batchSaveClientsToFirestore = async (clients: ClientProfile[]): Promise<number> => {
  if (!clients || clients.length === 0) return 0;
  await ensureAuth();

  const author = getActiveInstructor();
  const BATCH_SIZE = 400;
  let totalSaved = 0;

  for (let i = 0; i < clients.length; i += BATCH_SIZE) {
    const chunk = clients.slice(i, i + BATCH_SIZE);
    const batch = writeBatch(db);

    for (const c of chunk) {
      const docId = c.id || `cli-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const docRef = doc(db, 'clients', docId);
      const payload = cleanForFirestore({
        ...c,
        id: docId,
        author: c.author || author,
        updatedAt: Date.now(),
        createdAt: c.createdAt || Date.now(),
      });
      batch.set(docRef, payload, { merge: true });
    }

    await batch.commit();
    totalSaved += chunk.length;
  }

  notifySync(`✓ ${totalSaved} fiches clients enregistrées dans le Cloud`);
  return totalSaved;
};

/* -------------------------------------------------------------------------- */
/* 6. GESTION DES UTILISATEURS & PROFILS (AUTHENTIFICATION INDIVIDUELLE)      */
/* -------------------------------------------------------------------------- */
export const subscribeToUsers = (
  onData: (users: AppUser[]) => void,
  onError?: (err: Error) => void
) => {
  const colRef = collection(db, 'app_users');
  return onSnapshot(
    colRef,
    async snapshot => {
      if (snapshot.empty) {
        // Initialiser automatiquement avec Jérôme et Benoît si la collection est vide
        try {
          await seedDefaultUsersIfEmpty();
        } catch (e) {
          console.warn('Initialisation des utilisateurs par défaut différée:', e);
        }
        onData(DEFAULT_USERS);
        return;
      }
      const list: AppUser[] = [];
      snapshot.forEach(docSnap => {
        const rawUser = { id: docSnap.id, ...(docSnap.data() as any) } as AppUser;
        if (rawUser.id === 'usr_jerome' || rawUser.id === 'usr_benoit') {
          list.push({ ...rawUser, role: 'admin', isReadOnly: false });
        } else {
          list.push(rawUser);
        }
      });
      // Trier : Admin en premier, puis ordre alphabétique
      list.sort((a, b) => {
        if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
        return a.username.localeCompare(b.username);
      });
      onData(list);
    },
    error => {
      console.warn('Erreur abonnement utilisateurs Firestore:', error);
      onError?.(error);
      // Fallback sur les utilisateurs par défaut en local
      onData(DEFAULT_USERS);
    }
  );
};

export const seedDefaultUsersIfEmpty = async (): Promise<AppUser[]> => {
  try {
    await ensureAuth();
    const colRef = collection(db, 'app_users');
    const snap = await getDocs(colRef);
    if (!snap.empty) {
      const list: AppUser[] = [];
      snap.forEach(d => list.push({ id: d.id, ...(d.data() as any) }));
      return list;
    }

    const batch = writeBatch(db);
    for (const u of DEFAULT_USERS) {
      const docRef = doc(db, 'app_users', u.id);
      batch.set(docRef, cleanForFirestore(u));
    }
    await batch.commit();
    console.info('✓ Utilisateurs initiaux (Jérôme & Benoît) initialisés dans Firestore');
    return DEFAULT_USERS;
  } catch (err) {
    console.warn('Erreur seed default users:', err);
    return DEFAULT_USERS;
  }
};

export const saveUserToFirestore = async (user: AppUser): Promise<string> => {
  try {
    await ensureAuth();
    const docId = user.id || `usr_${user.username.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '_')}`;
    const docRef = doc(db, 'app_users', docId);
    const payload = cleanForFirestore({
      ...user,
      id: docId,
      updatedAt: Date.now(),
      createdAt: user.createdAt || Date.now(),
    });
    await setDoc(docRef, payload, { merge: true });
    notifySync(`✓ Profil de ${user.username} mis à jour`);
    return docId;
  } catch (error) {
    console.error('Erreur enregistrement utilisateur Firestore:', error);
    throw error;
  }
};

export const deleteUserFromFirestore = async (userId: string): Promise<void> => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'app_users', userId);
    await deleteDoc(docRef);
    notifySync('✓ Utilisateur supprimé');
  } catch (error) {
    console.error('Erreur suppression utilisateur Firestore:', error);
    throw error;
  }
};

/* -------------------------------------------------------------------------- */
/* 7. PARAMÈTRES DES SÉANCES PARTAGÉS EN TEMPS RÉEL (MODULE 1 & 2)            */
/* -------------------------------------------------------------------------- */

// Valeurs d'usine par défaut immuables (servira pour le bouton de remise à zéro du Module 2)
export const DEFAULT_SESSION_SETTINGS = {
  sdur: 60,       // Durée d'une séance (min)
  gs: 15,         // Pause été (min)
  gw: 30,         // Pause hors été (min)
  s0: '07-01',    // Été : début (MM-JJ)
  s1: '08-31',    // Été : fin (MM-JJ)
  pre: 60,        // 1re séance : min. après le lever
  post: 30,       // Fin de séance : min. avant le coucher
  rnd: 15,        // Débuts arrondis à (min)
  xon: true,      // Tolérer débordement
  xtol: 20,       // Débordement toléré (min)
  xpl: 'debut' as const, // Calage des créneaux
  cap: 1,         // Chars par séance
  all: true,      // Tout le jour si petit coef
  cmax: 50,       // Seuil coef roulage continu
  h0: 9,          // Pas avant 9h
  h1: 24,         // Pas après 24h
};

// Configuration complète par défaut (Module 2 : Réinitialisation globale)
export const DEFAULT_APP_SETTINGS: AppSettings = {
  sdur: 60,       // Durée d'une séance (min)
  gs: 15,         // Pause été (min)
  gw: 30,         // Pause hors été (min)
  s0: '07-01',    // Été : début (MM-JJ)
  s1: '08-31',    // Été : fin (MM-JJ)
  pre: 60,        // 1re séance : min. après le lever
  post: 30,       // Fin de séance : min. avant le coucher
  rnd: 15,        // Débuts arrondis à (min)
  xon: true,      // Tolérer débordement
  xtol: 20,       // Débordement toléré (min)
  xpl: 'debut',   // Calage des créneaux
  cap: 1,         // Chars par séance
  all: true,      // Tout le jour si petit coef
  cmax: 50,       // Seuil coef roulage continu
  pcor: false,    // Conservé pour compatibilité ascendante (remplacé par le modèle empirique)
  calculationMode: 'theorique', // Option B : SHOM brut par défaut, bascule optionnelle vers 'reel'
  L: 4.5,         // Seuil hauteur d'eau L (m)
  mg: 0,          // Marge marée (cm)
  lum: -1.1,      // Seuil luminosité lum (deg)
  lmg: 0,         // Marge luminosité (min)
  h0: 9,          // Pas avant 9h
  h1: 24,         // Pas après 24h
  les: false,     // Heure stricte été/hiver
  vmin: 8,        // Vent min (nœuds)
  vmax: 25,       // Vent max (nœuds)
  gmax: 35,       // Rafales max (nœuds)
  fmin: 1,        // Séances minimum par jour par défaut (1 séance suffit)
  fminCustomized: false,
};

export const subscribeToSessionSettings = (
  onData: (cloudSettings: Partial<AppSettings>) => void,
  onError?: (err: Error) => void
) => {
  const docRef = doc(db, 'app_config', 'session_settings');
  return onSnapshot(
    docRef,
    snapshot => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data) {
          // Filtrer les métadonnées et renvoyer les réglages
          const { updatedAt, updatedBy, ...settings } = data;
          onData(settings as Partial<AppSettings>);
          notifySync('✓ Réglages séances synchronisés');
        }
      }
    },
    error => {
      console.warn('Erreur écoute des réglages séances Firestore:', error);
      onError?.(error);
    }
  );
};

export const saveSessionSettingsToFirestore = async (
  newSettings: Partial<AppSettings>
): Promise<void> => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'app_config', 'session_settings');
    const author = getActiveInstructor();
    const payload = cleanForFirestore({
      ...newSettings,
      updatedBy: author,
      updatedAt: Date.now(),
    });
    await setDoc(docRef, payload, { merge: true });
    notifySync('✓ Réglages séances enregistrés dans le Cloud');
  } catch (error) {
    console.error('Erreur enregistrement réglages séances Firestore:', error);
    notifySync('⚠️ Erreur de sauvegarde des réglages');
    throw error;
  }
};

/**
 * Réinitialise tous les réglages partagés sur Firestore avec les valeurs d'origine de l'école (Module 2)
 */
export const resetAllSettingsToFirestore = async (): Promise<void> => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'app_config', 'session_settings');
    const author = getActiveInstructor();
    const payload = cleanForFirestore({
      ...DEFAULT_APP_SETTINGS,
      updatedBy: author,
      updatedAt: Date.now(),
    });
    await setDoc(docRef, payload);
    notifySync('✓ Paramètres réinitialisés aux valeurs par défaut');
  } catch (error) {
    console.error('Erreur réinitialisation réglages Firestore:', error);
    notifySync('⚠️ Erreur de réinitialisation des réglages');
    throw error;
  }
};

/* -------------------------------------------------------------------------- */
/* 8. ESPACE D'ÉCHANGE BEN ↔ JÉRÔME (MODULE 7)                                */
/* -------------------------------------------------------------------------- */

export const subscribeToTeamNotes = (
  onNotes: (notes: TeamNote[]) => void,
  onError?: (err: Error) => void
) => {
  const colRef = collection(db, 'team_notes');
  return onSnapshot(
    colRef,
    snapshot => {
      const list: TeamNote[] = [];
      snapshot.forEach(docSnap => {
        // Ignorer les documents techniques d'état, QCM et audit des données (stockés dans team_notes)
        if (
          docSnap.id === 'status_tech_notes' ||
          docSnap.id === 'qcm_tech_notes' ||
          docSnap.id === 'audit_data_c1_c2'
        ) {
          return;
        }
        const d = docSnap.data();
        const text = typeof d.content === 'string' ? d.content.trim() : '';
        if (!text) return;
        list.push({
          id: docSnap.id,
          author: d.author || 'Benoît',
          authorUid: typeof d.authorUid === 'string' ? d.authorUid : undefined,
          authorEmail: typeof d.authorEmail === 'string' ? d.authorEmail : undefined,
          category: d.category || 'organisation',
          content: d.content,
          createdAt: d.createdAt || Date.now(),
          isResolved: Boolean(d.isResolved),
          resolvedAt: d.resolvedAt,
          resolvedBy: d.resolvedBy,
        });
      });
      // Trier par date décroissante (plus récent d'abord)
      list.sort((a, b) => b.createdAt - a.createdAt);
      onNotes(list);
    },
    error => {
      console.warn('Erreur écoute des notes d\'équipe Firestore:', error);
      onError?.(error);
    }
  );
};

export const addTeamNoteToFirestore = async (
  note: Omit<TeamNote, 'id'>
): Promise<string> => {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) {
    throw new Error('Connexion Google vérifiée requise pour publier dans la boîte de dialogue.');
  }
  const cleanContent = (note.content || '').trim().slice(0, 5000);
  if (!cleanContent) {
    throw new Error('Le message ne peut pas être vide.');
  }
  const safeAuthor: 'Jérôme' | 'Benoît' = note.author === 'Jérôme' ? 'Jérôme' : 'Benoît';
  const safeCategory = (
    ['terrain', 'technique', 'organisation', 'autre'].includes(note.category)
      ? note.category
      : 'autre'
  ) as TeamNote['category'];

  const cleanId = `note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const path = `team_notes/${cleanId}`;
  try {
    const docRef = doc(db, 'team_notes', cleanId);
    const payload = cleanForFirestore({
      author: safeAuthor,
      authorUid: user.uid,
      authorEmail: user.email.toLowerCase(),
      category: safeCategory,
      content: cleanContent,
      createdAt: typeof note.createdAt === 'number' ? note.createdAt : Date.now(),
      isResolved: false,
    });
    await setDoc(docRef, payload);
    notifySync('✓ Message envoyé dans l\'espace d\'échange');
    return cleanId;
  } catch (error) {
    notifySync('⚠️ Erreur d\'envoi du message');
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const toggleTeamNoteResolvedInFirestore = async (
  noteId: string,
  isResolved: boolean,
  resolvedBy?: string
): Promise<void> => {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) {
    throw new Error('Connexion Google vérifiée requise.');
  }
  const safeResolver: 'Jérôme' | 'Benoît' =
    resolvedBy === 'Jérôme' ? 'Jérôme' : 'Benoît';
  const path = `team_notes/${noteId}`;
  try {
    const docRef = doc(db, 'team_notes', noteId);
    const payload = cleanForFirestore({
      isResolved: Boolean(isResolved),
      resolvedAt: isResolved ? Date.now() : null,
      resolvedBy: isResolved ? safeResolver : null,
    });
    await setDoc(docRef, payload, { merge: true });
    notifySync(isResolved ? '✓ Note marquée comme traitée' : '✓ Note remise en cours');
  } catch (error) {
    notifySync('⚠️ Erreur de mise à jour du message');
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const deleteTeamNoteFromFirestore = async (noteId: string): Promise<void> => {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) {
    throw new Error('Connexion Google vérifiée requise.');
  }
  const path = `team_notes/${noteId}`;
  try {
    const docRef = doc(db, 'team_notes', noteId);
    await deleteDoc(docRef);
    notifySync('✓ Note supprimée');
  } catch (error) {
    notifySync('⚠️ Erreur lors de la suppression');
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

export const checkExchangeMemberRole = async (
  email: string
): Promise<{ authorized: boolean; displayName: 'Jérôme' | 'Benoît' | null; isOwner: boolean }> => {
  const normEmail = email.trim().toLowerCase();
  if (normEmail === EXCHANGE_OWNER_EMAIL) {
    return { authorized: true, displayName: 'Benoît', isOwner: true };
  }
  try {
    const snap = await getDoc(doc(db, 'exchange_members', normEmail));
    if (snap.exists()) {
      const data = snap.data() as Partial<ExchangeMember>;
      return {
        authorized: true,
        displayName: data.displayName === 'Benoît' ? 'Benoît' : 'Jérôme',
        isOwner: false,
      };
    }
    return { authorized: false, displayName: null, isOwner: false };
  } catch {
    return { authorized: false, displayName: null, isOwner: false };
  }
};

export const subscribeToExchangeMembers = (
  onMembers: (members: ExchangeMember[]) => void,
  onError?: (err: Error) => void
) => {
  const colRef = collection(db, 'exchange_members');
  return onSnapshot(
    colRef,
    snapshot => {
      const list: ExchangeMember[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data() as Partial<ExchangeMember>;
        if (d.email) {
          list.push({
            email: d.email.toLowerCase(),
            displayName: d.displayName === 'Benoît' ? 'Benoît' : 'Jérôme',
            addedBy: d.addedBy || EXCHANGE_OWNER_EMAIL,
            addedAt: typeof d.addedAt === 'number' ? d.addedAt : Date.now(),
          });
        }
      });
      list.sort((a, b) => a.email.localeCompare(b.email));
      onMembers(list);
    },
    error => {
      onError?.(error);
    }
  );
};

export const addExchangeMemberToFirestore = async (
  rawEmail: string,
  displayName: 'Jérôme' | 'Benoît'
): Promise<void> => {
  const user = auth.currentUser;
  if (!user || !user.email || user.email.toLowerCase() !== EXCHANGE_OWNER_EMAIL) {
    throw new Error('Seul le propriétaire peut ajouter un compte autorisé.');
  }
  const email = rawEmail.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) || email.length > 160) {
    throw new Error('Adresse email Google invalide.');
  }
  const path = `exchange_members/${email}`;
  try {
    await setDoc(doc(db, 'exchange_members', email), {
      email,
      displayName,
      addedBy: user.email.toLowerCase(),
      addedAt: Date.now(),
    });
    notifySync(`✓ Accès boîte de dialogue autorisé pour ${email}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const removeExchangeMemberFromFirestore = async (rawEmail: string): Promise<void> => {
  const user = auth.currentUser;
  if (!user || !user.email || user.email.toLowerCase() !== EXCHANGE_OWNER_EMAIL) {
    throw new Error('Seul le propriétaire peut révoquer un compte autorisé.');
  }
  const email = rawEmail.trim().toLowerCase();
  const path = `exchange_members/${email}`;
  try {
    await deleteDoc(doc(db, 'exchange_members', email));
    notifySync(`✓ Accès révoqué pour ${email}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

/* -------------------------------------------------------------------------- */
/* 9. RELEVÉS GPS LIMITE BASSE DE ROULAGE (OBSERVATOIRE HYDRODYNAMIQUE)       */
/* -------------------------------------------------------------------------- */

export const subscribeToWaterlineGpsLogs = (
  onLogs: (logs: GpsWaterlineLog[]) => void,
  onError?: (err: Error) => void
) => {
  const colRef = collection(db, 'waterline_gps_logs');
  return onSnapshot(
    colRef,
    snapshot => {
      const list: GpsWaterlineLog[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          timestamp: d.timestamp || Date.now(),
          dateStr: d.dateStr || '',
          timeStr: d.timeStr || '',
          author: d.author || 'Jérôme',
          latitude: Number(d.latitude) || 0,
          longitude: Number(d.longitude) || 0,
          altitude: d.altitude != null ? Number(d.altitude) : null,
          accuracyM: Number(d.accuracyM) || 0,
          accuracyQuality: d.accuracyQuality || 'medium',
          weatherSnapshot: {
            windSpeedKts: Number(d.weatherSnapshot?.windSpeedKts) || 0,
            windGustKts: Number(d.weatherSnapshot?.windGustKts) || 0,
            windDirectionDeg: Number(d.weatherSnapshot?.windDirectionDeg) || 0,
            windDirectionComp: d.weatherSnapshot?.windDirectionComp || 'O',
            pressureHpa: Number(d.weatherSnapshot?.pressureHpa) || 1013,
            waveHeightM: d.weatherSnapshot?.waveHeightM != null ? Number(d.weatherSnapshot.waveHeightM) : undefined,
            wavePeriodS: d.weatherSnapshot?.wavePeriodS != null ? Number(d.weatherSnapshot.wavePeriodS) : undefined,
          },
          theoreticalWaterHeightM: Number(d.theoreticalWaterHeightM) || 0,
          correctedWaterHeightM: Number(d.correctedWaterHeightM) || 0,
          schoolThresholdM: Number(d.schoolThresholdM) || 4.5,
          rawSurcoteCm: Number(d.rawSurcoteCm) || 0,
          correctedSurcoteCm: Number(d.correctedSurcoteCm) || 0,
          measuredWidthFromDuneM: d.measuredWidthFromDuneM != null ? Number(d.measuredWidthFromDuneM) : undefined,
          usableWidthM: d.usableWidthM != null ? Number(d.usableWidthM) : undefined,
          upperSoftMarginM: d.upperSoftMarginM != null ? Number(d.upperSoftMarginM) : undefined,
          upperLimitSource:
            d.upperLimitSource === 'gps_high_mark' ||
            d.upperLimitSource === 'manual_day' ||
            d.upperLimitSource === 'prev_pm_auto' ||
            d.upperLimitSource === 'fixed'
              ? d.upperLimitSource
              : undefined,
          upperLimitLat: d.upperLimitLat != null ? Number(d.upperLimitLat) : undefined,
          upperLimitLon: d.upperLimitLon != null ? Number(d.upperLimitLon) : undefined,
          prevPmHeightM: d.prevPmHeightM != null ? Number(d.prevPmHeightM) : undefined,
          beachZone: d.beachZone,
          lateralPosFromLeftM: d.lateralPosFromLeftM != null ? Number(d.lateralPosFromLeftM) : undefined,
          lateralPosPct: d.lateralPosPct != null ? Number(d.lateralPosPct) : undefined,
          isInsideZone: d.isInsideZone != null ? Boolean(d.isInsideZone) : undefined,
          cadreProfileUsed: d.cadreProfileUsed === 'mairie' || d.cadreProfileUsed === 'jerome' ? d.cadreProfileUsed : undefined,
          realWeatherSnapshot: d.realWeatherSnapshot || undefined,
          consolidationStatus: d.consolidationStatus || undefined,
          offlineQueued: d.offlineQueued != null ? Boolean(d.offlineQueued) : undefined,
          beachState: d.beachState,
          note: d.note,
          createdAt: d.createdAt || Date.now(),
          updatedAt: d.updatedAt != null ? Number(d.updatedAt) : undefined,
        });
      });
      // Trier par date/heure décroissante (plus récent d'abord)
      list.sort((a, b) => b.timestamp - a.timestamp);
      onLogs(list);
    },
    error => {
      console.warn('Erreur écoute relevés GPS Firestore:', error);
      onError?.(error);
    }
  );
};

export const upsertWaterlineGpsLogToFirestore = async (
  log: Omit<GpsWaterlineLog, 'id'>,
  existingId?: string
): Promise<{ id: string; isUpdated: boolean }> => {
  const cleanId = existingId || `gps_${log.timestamp || Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const path = `waterline_gps_logs/${cleanId}`;
  try {
    await ensureAuth();
    const docRef = doc(db, 'waterline_gps_logs', cleanId);
    const payload = cleanForFirestore({
      ...log,
      createdAt: log.createdAt || Date.now(),
      updatedAt: Date.now(),
    });
    await setDoc(docRef, payload, { merge: true });
    notifySync(existingId ? '🛡️ Relevé GPS mis à jour (sécurité anti-doublon)' : '✓ Relevé GPS limite d\'eau enregistré');
    return { id: cleanId, isUpdated: Boolean(existingId) };
  } catch (error) {
    notifySync('⚠️ Erreur d\'enregistrement GPS');
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const addWaterlineGpsLogToFirestore = async (
  log: Omit<GpsWaterlineLog, 'id'>
): Promise<string> => {
  const res = await upsertWaterlineGpsLogToFirestore(log);
  return res.id;
};

export const deleteWaterlineGpsLogFromFirestore = async (logId: string): Promise<void> => {
  const path = `waterline_gps_logs/${logId}`;
  try {
    await ensureAuth();
    const docRef = doc(db, 'waterline_gps_logs', logId);
    await deleteDoc(docRef);
    notifySync('✓ Relevé GPS supprimé');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

/* -------------------------------------------------------------------------- */
/* 9B. CADRE TERRAIN DE ROULAGE (DUNE + CÔTÉS GAUCHE/DROITE MAIRIE & JÉRÔME)  */
/* -------------------------------------------------------------------------- */

export const subscribeToBeachCadreConfig = (
  onData: (config: BeachCadreConfig) => void,
  onError?: (err: Error) => void
) => {
  const docRef = doc(db, 'app_config', 'beach_cadre_roulage');
  return onSnapshot(
    docRef,
    snapshot => {
      const def = createDefaultBeachCadreConfig();
      if (snapshot.exists()) {
        const d = snapshot.data() as Partial<BeachCadreConfig>;
        const merged: BeachCadreConfig = {
          activeProfile: d.activeProfile === 'mairie' ? 'mairie' : 'jerome',
          profiles: {
            jerome: { ...def.profiles.jerome, ...(d.profiles?.jerome || {}) },
            mairie: { ...def.profiles.mairie, ...(d.profiles?.mairie || {}) },
          },
          sandState: d.sandState,
          updatedAt: d.updatedAt,
          updatedBy: d.updatedBy,
        };
        saveStoredBeachCadreConfig(merged);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cv-sand-state-updated', { detail: merged.sandState || null }));
        }
        onData(merged);
      } else {
        onData(def);
      }
    },
    error => {
      console.warn('Erreur écoute cadre terrain Firestore:', error);
      onError?.(error);
    }
  );
};

export const saveBeachCadreConfigToFirestore = async (
  config: BeachCadreConfig,
  authorOverride?: string
): Promise<void> => {
  const path = 'app_config/beach_cadre_roulage';
  try {
    await ensureAuth();
    const rawAuthor = authorOverride || getActiveInstructor();
    const allowedAuthors = ['Jérôme', 'Benoît', 'Admin', 'Jerome', 'Benoit'];
    const safeAuthor = allowedAuthors.includes(rawAuthor) ? rawAuthor : 'Jérôme';
    const docRef = doc(db, 'app_config', 'beach_cadre_roulage');
    const payload = cleanForFirestore({
      ...config,
      updatedBy: safeAuthor,
      updatedAt: Date.now(),
    });
    await setDoc(docRef, payload);
    saveStoredBeachCadreConfig({ ...config, updatedBy: safeAuthor, updatedAt: Date.now() });
    notifySync('✓ Cadre terrain de roulage enregistré dans le Cloud');
  } catch (error) {
    notifySync('⚠️ Erreur de sauvegarde du cadre terrain');
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

/* -------------------------------------------------------------------------- */
/* 7. GESTION DES NOTES TECHNIQUES TRAITÉES & ARCHIVÉES (JÉRÔME & BENOÎT)     */
/* -------------------------------------------------------------------------- */
export interface ProcessedTechNoteInfo {
  isProcessed: boolean;
  processedAt?: number;
  processedBy?: string;
  resolutionNote?: string;
}

export type ProcessedTechNotesMap = Record<string, ProcessedTechNoteInfo>;

export const subscribeToProcessedTechNotes = (
  onData: (data: ProcessedTechNotesMap) => void,
  onError?: (err: Error) => void
) => {
  const docRef = doc(db, 'team_notes', 'status_tech_notes');
  return onSnapshot(
    docRef,
    snap => {
      if (snap.exists()) {
        const raw = snap.data();
        const clean: ProcessedTechNotesMap = {};
        Object.entries(raw).forEach(([k, v]) => {
          if (k !== 'updatedAt' && v && typeof v === 'object') {
            clean[k] = v as ProcessedTechNoteInfo;
          }
        });
        onData(clean);
      } else {
        onData({});
      }
    },
    error => {
      console.warn('Erreur écoute statut notes techniques Firestore:', error);
      onError?.(error);
    }
  );
};

export const setTechNoteProcessedInFirestore = async (
  noteId: string,
  isProcessed: boolean,
  processedBy?: string,
  resolutionNote?: string
): Promise<void> => {
  try {
    await ensureAuth();
    const docRef = doc(db, 'team_notes', 'status_tech_notes');
    const updatePayload = {
      [noteId]: cleanForFirestore({
        isProcessed,
        processedAt: isProcessed ? Date.now() : null,
        processedBy: isProcessed ? (processedBy || getActiveInstructor()) : null,
        resolutionNote: isProcessed ? (resolutionNote || null) : null,
      }),
      updatedAt: Date.now(),
    };
    await setDoc(docRef, updatePayload, { merge: true });
    notifySync(isProcessed ? '✓ Note marquée comme traitée et archivée' : '✓ Note remise en actif');
  } catch (error) {
    console.error('Erreur setTechNoteProcessedInFirestore:', error);
    throw error;
  }
};

export interface TechNoteQcmSubmission {
  noteId: string;
  answers: Record<string, string[]>;
  notes: Record<string, string>;
  respondent: string;
  submittedAt: number;
  answeredCount: number;
  totalQuestions: number;
}

export type TechNoteQcmMap = Record<string, TechNoteQcmSubmission>;

export const subscribeToTechNoteQcms = (
  onData: (data: TechNoteQcmMap) => void,
  onError?: (err: Error) => void
) => {
  const docRef = doc(db, 'team_notes', 'qcm_tech_notes');
  return onSnapshot(
    docRef,
    snap => {
      if (snap.exists()) {
        const raw = snap.data();
        const clean: TechNoteQcmMap = {};
        Object.entries(raw).forEach(([k, v]) => {
          if (k !== 'updatedAt' && v && typeof v === 'object') {
            clean[k] = v as TechNoteQcmSubmission;
          }
        });
        onData(clean);
      } else {
        onData({});
      }
    },
    error => {
      console.warn('Erreur écoute QCM notes techniques Firestore:', error);
      onError?.(error);
    }
  );
};

export const saveTechNoteQcmToFirestore = async (
  noteId: string,
  submission: TechNoteQcmSubmission
): Promise<void> => {
  const path = 'team_notes/qcm_tech_notes';
  try {
    await ensureAuth();
    const docRef = doc(db, 'team_notes', 'qcm_tech_notes');
    const updatePayload = {
      [noteId]: cleanForFirestore(submission),
      updatedAt: Date.now(),
    };
    await setDoc(docRef, updatePayload, { merge: true });
    notifySync('✓ Réponses QCM enregistrées et synchronisées');
  } catch (error) {
    notifySync('⚠️ Erreur de sauvegarde du QCM');
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const deleteTechNoteQcmFromFirestore = async (noteId: string): Promise<void> => {
  const path = 'team_notes/qcm_tech_notes';
  try {
    await ensureAuth();
    const docRef = doc(db, 'team_notes', 'qcm_tech_notes');
    await setDoc(
      docRef,
      {
        [noteId]: deleteField(),
        updatedAt: Date.now(),
      },
      { merge: true }
    );
    notifySync('↩️ Réponses QCM réinitialisées dans le Cloud');
  } catch (error) {
    notifySync('⚠️ Erreur lors de la réinitialisation du QCM');
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

/* -------------------------------------------------------------------------- */
/* 10. AUDIT & VALIDATION DE COHÉRENCE DES DONNÉES EXISTANTES (C1 / C2)       */
/* -------------------------------------------------------------------------- */
export interface DataAuditEntrySignOff {
  entryKey: string;
  verified: boolean;
  verifiedBy: string;
  verifiedAt: number;
  note?: string;
}

export type DataAuditSignOffMap = Record<string, DataAuditEntrySignOff>;

export const subscribeToDataAudit = (
  onData: (data: DataAuditSignOffMap) => void,
  onError?: (err: Error) => void
) => {
  const docRef = doc(db, 'team_notes', 'audit_data_c1_c2');
  return onSnapshot(
    docRef,
    snap => {
      if (snap.exists()) {
        const raw = snap.data();
        const clean: DataAuditSignOffMap = {};
        Object.entries(raw).forEach(([k, v]) => {
          if (k !== 'updatedAt' && v && typeof v === 'object') {
            clean[k] = v as DataAuditEntrySignOff;
          }
        });
        onData(clean);
      } else {
        onData({});
      }
    },
    error => {
      console.warn('Erreur écoute audit données Firestore:', error);
      onError?.(error);
    }
  );
};

export const saveDataAuditSignOffToFirestore = async (
  entryKey: string,
  signOff: DataAuditEntrySignOff | null
): Promise<void> => {
  const path = 'team_notes/audit_data_c1_c2';
  try {
    await ensureAuth();
    const docRef = doc(db, 'team_notes', 'audit_data_c1_c2');
    const updatePayload = {
      [entryKey]: signOff ? cleanForFirestore(signOff) : null,
      updatedAt: Date.now(),
    };
    await setDoc(docRef, updatePayload, { merge: true });
    notifySync(
      signOff?.verified
        ? '✓ Donnée validée comme cohérente dans le Cloud'
        : '↩️ Validation retirée pour réexamen'
    );
  } catch (error) {
    notifySync('⚠️ Erreur de sauvegarde du visa d’audit');
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const batchSaveDataAuditSignOffsToFirestore = async (
  entries: Record<string, DataAuditEntrySignOff | null>
): Promise<void> => {
  const keys = Object.keys(entries);
  if (keys.length === 0) return;
  const path = 'team_notes/audit_data_c1_c2';
  try {
    await ensureAuth();
    const docRef = doc(db, 'team_notes', 'audit_data_c1_c2');
    const updatePayload: Record<string, any> = {
      updatedAt: Date.now(),
    };
    let approvedCount = 0;
    keys.forEach(k => {
      const val = entries[k];
      if (val && val.verified) approvedCount++;
      updatePayload[k] = val ? cleanForFirestore(val) : null;
    });
    await setDoc(docRef, updatePayload, { merge: true });
    notifySync(
      approvedCount > 0
        ? `✓ ${approvedCount} entrée${approvedCount > 1 ? 's' : ''} validée${approvedCount > 1 ? 's' : ''} dans le Cloud`
        : `↩️ ${keys.length} visa${keys.length > 1 ? 's' : ''} retiré${keys.length > 1 ? 's' : ''}`
    );
  } catch (error) {
    notifySync('⚠️ Erreur lors de la mise à jour groupée');
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};
