export interface TechNoteQcmOption {
  id: string;
  label: string;
  detail: string;
  recommended?: boolean;
}

export interface TechNoteQcmQuestion {
  id: string;
  title: string;
  tag: string;
  description: string;
  type: 'radio' | 'checkbox';
  placeholder: string;
  options: TechNoteQcmOption[];
}

export interface TechNoteQcmDefinition {
  noteId: string;
  title: string;
  subtitle: string;
  accentColor: string;
  closedByDefault?: boolean;
  contextTitle: string;
  contextBullets: string[];
  exampleImageUrl?: string;
  exampleImageCaption?: string;
  exampleSlots?: {
    timeLabel: string;
    instructor: string;
    details: string;
    borderColor: string;
  }[];
  questions: TechNoteQcmQuestion[];
}

export const TECH_NOTE_QCMS: Record<string, TechNoteQcmDefinition> = {
  'note-validation-parcours-6-etapes': {
    noteId: 'note-validation-parcours-6-etapes',
    title: 'QCM · Validation du Cheminement en 6 Étapes & Dernières Évolutions',
    subtitle: 'Comprendre la logique bout-en-bout (Cycle 1 → Cycle 2 → Stats → Modèle Empirique → Équipe → Clients) et valider les nouveautés',
    accentColor: '#0284c7',
    contextTitle: '🧭 Notre cheminement complet en 6 étapes',
    contextBullets: [
      'Étape 1 · Calendrier & Validation (Onglet 1) : prépare l’offre publiable pour l’outil de réservation (règle 09h, coef ≤ 50). Le « bouclier 0 inscrit » est prévu mais attend la connexion billetterie.',
      'Étape 2 · Cycle 2 Météo (Onglet 2) : VERROU STRICT — seuls les créneaux validés en Étape 1 sont pilotables (Maintenir / ⚙️ Ajuster ouverts même à 0 char saisi tant que le lien billetterie n’est pas branché). + Doubler 2e moniteur (Youenn CQP +8 → 20 chars, Katleen +12 → 24 chars), Winds-Up + AROME + axe 335°/155°, Loupe Δ cm, REX.',
      'Étape 3 · Module Statistique : pilotage sans double saisie issu des Étapes 1 & 2, remplissage dynamique (12 / 20 / 24 chars), séparation Vie 1 / Vie 2 / Absentéisme, fusion « Ferme / Fermé » & bouton « ✏️ Préciser ».',
      'Étape 4 · Modèle Empirique & Étalonnage GPS : passage du théorique SHOM au réel terrain (pression +1 cm/hPa, cadre Dune/Mairie, 300 relevés GPS 3 zones + bâches, schéma Litto3D pente 1,15 %).',
      'Étape 5 · Hypothèses, Comptes & Liaison : droits séparés (Admin Jérôme/Benoît vs Moniteur Youenn/Katleen en REX vs Lecture seule), notes + QCM synchronisés Cloud et fil d’échange Ben ↔ Jérôme.',
      'Étape 6 · Base de Données Clients (CRM École) : alimentation continue depuis les réservations par créneau (mono/bi, formule, règlement), historique pilotes, export CSV et préparation du Pont 2 billetterie.',
    ],
    questions: [
      {
        id: 'q1',
        title: 'Validation 1 · Étape 1 (Calendrier & Validation C1) : préparation de l’offre & bouclier 0 inscrit',
        tag: 'Étape 1 · Cycle 1',
        description: 'La logique de préparation de l’offre (règle des 9h00, coef ≤ 50, seuils Lestrevet, distinction « À ne pas publier ») et le report du « bouclier 0 inscrit » en attente du lien billetterie te conviennent-ils ?',
        type: 'radio',
        placeholder: 'Retours sur le calendrier C1, les seuils d’ouverture ou d’autres motifs souhaités…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Validé tel quel · Préparation claire de l’offre publiable avant branchement billetterie',
            detail: 'Règles de base (9h00, coef ≤ 50, seuils Lestrevet) et mise en attente du bouclier 0 inscrit validées.',
          },
          {
            id: 'opt_b',
            label: 'Validé avec ajustement mineur · Principe bon, j’ajoute une précision ci-dessous',
            detail: 'Ex. ajout d’un motif de fermeture spécifique ou ajustement de règle d’ouverture.',
          },
          {
            id: 'opt_c',
            label: 'À revoir ensemble · Besoin d’adapter le fonctionnement de Cycle 1',
            detail: 'Nous réajusterons ensemble l’étape de validation des créneaux.',
          },
        ],
      },
      {
        id: 'q2',
        title: 'Validation 2 · Étape 2 (Cycle 2 Météo) : verrou C1→C2, dédoublement & outil terrain',
        tag: 'Étape 2 · Cycle 2',
        description: 'Valides-tu le verrou strict C1 → C2, le déblocage temporaire des boutons même à 0 char saisi, le dédoublement 2e moniteur (Youenn CQP 20 / Katleen 24) et les outils météo (Winds-Up + AROME + Loupe Δ cm) ?',
        type: 'radio',
        placeholder: 'Retours sur le verrou C1→C2, les outils météo, la Loupe Δ cm ou le dédoublement…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Validé tel quel · Verrou C1→C2 sûr, outils météo complets et dédoublement adapté à la haute saison',
            detail: 'Lecture complète avec Winds-Up, AROME, Loupe Δ cm et gestion CQP / diplômé.',
          },
          {
            id: 'opt_b',
            label: 'Validé avec ajustement · Principe validé, un détail d’affichage ou de calcul à affiner',
            detail: 'Je précise ci-dessous le détail souhaité (bouton, vent, loupe ou plafond chars).',
          },
          {
            id: 'opt_c',
            label: 'À assouplir · Je souhaite pouvoir ajouter/débloquer exceptionnellement un créneau depuis Cycle 2',
            detail: 'Prévoir une dérogation manuelle exceptionnelle directement en Cycle 2.',
          },
        ],
      },
      {
        id: 'q3',
        title: 'Validation 3 · Étape 3 (Module Statistique) : fusion Ferme/Fermé & précision des motifs',
        tag: 'Étape 3 · Stats',
        description: 'La séparation Vie 1 / Vie 2 / Absentéisme, le calcul de remplissage dynamique (12 / 20 / 24 chars), la fusion « Ferme / Fermé » et le bouton « ✏️ Préciser » répondent-ils à ton besoin de suivi ?',
        type: 'radio',
        placeholder: 'Autres indicateurs utiles pour le bilan de saison ou remarques sur les motifs…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Validé tel quel · Stats fidèles, remplissage juste et reclassement simple des anciens « Fermé »',
            detail: 'Aucune double saisie, bilan lisible en temps réel.',
          },
          {
            id: 'opt_b',
            label: 'Validé + idée complémentaire · C’est bon, j’aimerais un indicateur supplémentaire noté ci-dessous',
            detail: 'J’ajoute ma suggestion dans le commentaire.',
          },
          {
            id: 'opt_c',
            label: 'À revoir ensemble · Un calcul ou libellé statistique reste à ajuster',
            detail: 'À reprendre ensemble lors du prochain point.',
          },
        ],
      },
      {
        id: 'q4',
        title: 'Validation 4 · Étape 4 (Modèle Empirique & Étalonnage GPS) : protocole & schéma Litto3D',
        tag: 'Étape 4 · Empirique',
        description: 'Le protocole d’étalonnage (cadre Dune/Mairie, objectif 300 relevés sur 3 zones + tag bâches, correction pression +1 cm/hPa et profil Litto3D pente 1,15 %) te paraît-il réaliste et clair sur la plage ?',
        type: 'radio',
        placeholder: 'Impressions après test sur la plage ou lors de dépressions/anticyclones…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Validé tel quel · Protocole clair et complémentaire pour passer du SHOM au réel terrain',
            detail: 'Le croisement pression + GPS + bâches permet d’affiner concrètement les seuils.',
          },
          {
            id: 'opt_b',
            label: 'Validé avec ajustement · À affiner après les prochains relevés GPS sur la plage',
            detail: 'On continue les mesures terrain pour caler le modèle empirique réel.',
          },
          {
            id: 'opt_c',
            label: 'À simplifier · Trop technique, je préfère un affichage plus synthétique',
            detail: 'Alléger la lecture du module d’étalonnage GPS.',
          },
        ],
      },
      {
        id: 'q5',
        title: 'Validation 5 · Étape 5 (Hypothèses, Comptes Équipe & Espace d’Échange Ben ↔ Jérôme)',
        tag: 'Étape 5 · Équipe & Suivi',
        description: 'La séparation des comptes (Admin Jérôme/Benoît vs Moniteur REX Youenn/Katleen) et le fonctionnement par Notes + QCM + 💬 Liaison conviennent-ils pour piloter l’évolution de l’app ?',
        type: 'radio',
        placeholder: 'Besoin d’un compte supplémentaire, droits moniteurs ou retour sur la Liaison…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Validé tel quel · Droits bien sécurisés pour l’équipe et suivi clair des décisions avec Benoît',
            detail: 'Les moniteurs accèdent au terrain/REX sans risque de modifier les seuils ou le Cycle 1.',
          },
          {
            id: 'opt_b',
            label: 'Validé avec précision · Ok sur le principe, avec une demande sur les droits ou un compte moniteur ci-dessous',
            detail: 'Précision ajoutée en commentaire.',
          },
          {
            id: 'opt_c',
            label: 'À ajuster · Je souhaite modifier les permissions d’accès ou la présentation des notes',
            detail: 'À revoir ensemble.',
          },
        ],
      },
      {
        id: 'q6',
        title: 'Validation 6 · Étape 6 (Base de Données Clients) & Priorité pour la suite',
        tag: 'Étape 6 · Clients & Suite',
        description: 'La constitution progressive de la base clients depuis les créneaux te convient-elle, et quelle est ta priorité principale pour la prochaine étape ? (plusieurs choix possibles)',
        type: 'checkbox',
        placeholder: 'Ex. champs client manquants (poids, âge, formule favorite, certificat…), priorités de saison…',
        options: [
          {
            id: 'opt_1',
            recommended: true,
            label: 'Base Clients validée · L’alimentation automatique depuis les réservations créneau correspond à mon besoin',
            detail: 'Chaque élève inscrit enrichit automatiquement le CRM école sans ressaisie.',
          },
          {
            id: 'opt_2',
            label: 'Priorité terrain · Enchaîner les relevés GPS sur la plage pour caler le modèle empirique réel',
            detail: 'Objectif 300 mesures sur Lestrevet / Lieue de Grève / Pentrez.',
          },
          {
            id: 'opt_3',
            label: 'Priorité réservation · Préparer la connexion avec l’outil de réservation externe (« Deux Ponts »)',
            detail: 'Synchroniser les créneaux validés (Pont 1) et les inscrits clients (Pont 2).',
          },
          {
            id: 'opt_4',
            label: 'Champs CRM complémentaires · Ajouter des infos utiles sur la fiche client (précisées ci-dessous)',
            detail: 'Compléter la fiche pilote avec des informations métier.',
          },
        ],
      },
    ],
  },
  'note-creneaux-simultanes-ete': {
    noteId: 'note-creneaux-simultanes-ete',
    title: 'QCM · Créneaux Simultanés d’Été & Multi-Moniteurs',
    subtitle: 'Cas type : 2 séances sur la même tranche horaire (ex. 15h Jérôme + 15h Katleen)',
    accentColor: '#7c3aed',
    closedByDefault: true,
    contextTitle: '☀️ Pourquoi ce cadrage est nécessaire avant l’été ?',
    contextBullets: [
      'Aujourd’hui dans le moteur, chaque créneau est identifié uniquement par son heure de début (ex. 15:00) avec une règle de 12 chars max / moniteur.',
      'En haute saison, deux séances peuvent tourner à la même heure (ex. 15h00 Jérôme + 15h00 Katleen).',
      'Tes réponses fixent comment séparer les inscrits, le plafond total de chars du club et l’affichage téléphone.',
    ],
    exampleSlots: [
      {
        timeLabel: '15h00 – 16h30',
        instructor: '👤 Jérôme',
        details: 'Découverte / Grand public · 10 / 12 chars (Cycle 2 actif)',
        borderColor: '#0284c7',
      },
      {
        timeLabel: '15h00 – 16h30',
        instructor: '👤 Katleen',
        details: 'Groupe / Stage · 6 / 12 chars · Total parc simultané : 16 chars',
        borderColor: '#7c3aed',
      },
    ],
    questions: [
      {
        id: 'q1',
        title: 'Question 1 · Modèle choisi quand deux séances roulent sur la même heure (ex. 15h)',
        tag: 'Architecture Cycle 1 & 2',
        description: 'Comment préfères-tu structurer deux séances simultanées à 15h00 dans l’application ?',
        type: 'radio',
        placeholder: 'Précision de Jérôme sur la séparation ou le regroupement des groupes de 15h…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Option A (Recommandée) · 2 séances bien distinctes à 15h',
            detail:
              'Chacune a son moniteur (Jérôme / Katleen), sa jauge 12 chars, sa liste d’élèves, son décalage/annulation Cycle 2 indépendant et son REX propre.',
          },
          {
            id: 'opt_b',
            label: 'Option B · 1 seul gros créneau 15h multi-moniteurs (ex. 24 chars)',
            detail: 'Un créneau unique à 24 places max, où les groupes sont répartis sur place à l’oral.',
          },
          {
            id: 'opt_c',
            label: 'Option C · Passage manuel via « Modifier les créneaux »',
            detail: 'Garder le fonctionnement actuel et ajouter la 2e séance à la main au cas par cas.',
          },
        ],
      },
      {
        id: 'q2',
        title: 'Question 2 · Horaires, durées et formules des séances en parallèle',
        tag: 'Souplesse Horaires',
        description: 'Lorsque Jérôme et Katleen encadrent en même temps l’après-midi, leurs créneaux sont-ils strictement calqués ou parfois différents ?',
        type: 'radio',
        placeholder: 'Exemples concrets de l’été dernier (heures, durées, types de public)…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Option A (Souple) · Même départ par défaut, fin ou formule modifiables',
            detail: 'Ex. 15h–16h30 Découverte (Jérôme) et 15h–17h00 Perfectionnement / Stage (Katleen).',
          },
          {
            id: 'opt_b',
            label: 'Option B (Identique) · Dédoublement strict à l’identique',
            detail: 'Toujours exactement les mêmes horaires et la même durée que le créneau marée calculé.',
          },
          {
            id: 'opt_c',
            label: 'Option C (Décalage accueil) · Départs parfois décalés de 15–30 min',
            detail: 'Ex. 15h00 Jérôme / 15h15 Katleen pour fluidifier les briefings au parking.',
          },
        ],
      },
      {
        id: 'q3',
        title: 'Question 3 · Limite matériel : jauge moniteur (12 chars) vs parc total simultané',
        tag: 'Parc Chars & Sécurité',
        description: '1 moniteur = 12 chars max. Si deux moniteurs tournent à 15h00 en même temps, combien de chars du club peuvent sortir simultanément ?',
        type: 'radio',
        placeholder: 'Indiquer ici le nombre exact de chars roulants disponibles au parc (monos + bis)…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Option A (Recommandée) · Plafond global « Parc simultané » dans les réglages',
            detail: 'Ex. 16 ou 18 chars max au parc : alerte rouge si Jérôme + Katleen dépassent ce parc à 15h.',
          },
          {
            id: 'opt_b',
            label: 'Option B (Fine Mono / Bi) · Plafond séparé Monoplaces et Biplaces',
            detail: 'Alerte distincte si on manque de biplaces ou de monoplaces utilisables en même temps.',
          },
          {
            id: 'opt_c',
            label: 'Option C · Uniquement 12 chars max par moniteur (jusqu’à 24)',
            detail: 'Pas de limite globale de parc nécessaire dans l’app.',
          },
        ],
      },
      {
        id: 'q4',
        title: 'Question 4 · Gestion des moniteurs & accès à l’app (Katleen, saisonniers…)',
        tag: 'Équipe & Accès',
        description: 'Comment Katleen (ou un autre moniteur d’été) doit-elle être gérée dans « Ça roule ? » ?',
        type: 'radio',
        placeholder: 'Prénoms habituels des moniteurs d’été et besoin éventuel de comptage d’heures…',
        options: [
          {
            id: 'opt_a',
            label: 'Option A (Simple) · Liste de prénoms paramétrable pilotée par Jérôme',
            detail: 'Choix rapide (Jérôme, Katleen, renfort…) sur chaque créneau sans créer de compte séparé.',
          },
          {
            id: 'opt_b',
            label: 'Option B (Autonomie terrain) · Accès moniteur dédié pour Katleen',
            detail: 'Elle consulte ses élèves de 15h sur son téléphone et saisit son REX, sans accès admin.',
          },
          {
            id: 'opt_c',
            label: 'Option C · Compte partagé / lecture seule',
            detail: 'Elle utilise simplement le compte partagé / lecture seule pour consulter le planning du jour.',
          },
        ],
      },
      {
        id: 'q5',
        title: 'Question 5 · Comment déclencher le doublon à 15h au quotidien ?',
        tag: 'Ergonomie Planning',
        description: 'Quel geste veux-tu avoir dans l’écran du jour pour ajouter la deuxième séance de Katleen ?',
        type: 'radio',
        placeholder: 'Périodes de l’année concernées (juillet-août, ponts de mai, Toussaint ?)…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Option A (1 clic) · Bouton « + Doubler (2e moniteur) » sur le créneau',
            detail: 'Copie l’horaire marée en 1 tap et assigne Katleen à côté de ta séance.',
          },
          {
            id: 'opt_b',
            label: 'Option B (Au remplissage) · Ouverture de la 2e séance à 10–12 chars',
            detail: 'On publie 1 séance au départ, puis on ajoute le doublon quand la première est presque pleine.',
          },
          {
            id: 'opt_c',
            label: 'Option C (Automatique été) · Mode Haute Saison sur juillet–août',
            detail: 'Plage de dates paramétrable qui ouvre 2 créneaux d’office les après-midis d’été.',
          },
        ],
      },
      {
        id: 'q6',
        title: 'Question 6 · Affichage Calendrier, Agenda & Suivi des heures par moniteur',
        tag: 'Lisibilité & Stats',
        description: 'Comment afficher ces créneaux doublés sans surcharger l’écran sur smartphone ? (plusieurs choix possibles)',
        type: 'checkbox',
        placeholder: 'Autres besoins d’affichage ou contraintes de l’été (rotation matériel, navette, pauses)…',
        options: [
          {
            id: 'opt_1',
            label: 'Choix 1 · Badge prénom/couleur par moniteur (👤 Jérôme / 👤 Katleen)',
            detail: 'Identification visuelle immédiate sur chaque carte de séance du jour.',
          },
          {
            id: 'opt_2',
            label: 'Choix 2 · Filtre rapide « Toutes / Mes séances » dans la journée',
            detail: 'Permet à chacun d’isoler uniquement ses créneaux sur petit écran.',
          },
          {
            id: 'opt_3',
            label: 'Choix 3 · Séparation des heures roulées & chars par moniteur en stats',
            detail: 'Prépare le comptage individuel d’heures et de chars (en lien avec Axes d’Amélioration).',
          },
        ],
      },
    ],
  },

  'note-orientation-plage-lestrevet': {
    noteId: 'note-orientation-plage-lestrevet',
    title: 'QCM · Orientation Plage, Balise Pentrez vs Lestrevet & Zones GPS',
    subtitle: 'Calage des secteurs de vent (~335°/155°), de la houle OSO et des 3 zones de la baie',
    accentColor: '#0284c7',
    closedByDefault: true,
    contextTitle: '📍 Repères du plan de la baie (Pentrez ↔ Lestrevet)',
    contextBullets: [
      'Axe réel de la plage : NNO ↔ SSE (~335° / 155°), ouvert face à l’OSO (~245°) sur la baie de Douarnenez.',
      'Arrière-pays : terres et reliefs de Kervennec juste derrière l’école à l’ENE (~65°).',
      '3 secteurs sur ~3–4 km : Plage de Pentrez (Nord · Balise Winds-Up Spot 66), La Lieue de Grève (Centre) et Plage de Lestrevet / École (Sud).',
    ],
    exampleImageUrl: '/assets/aistudio/image_1995386a.png',
    exampleImageCaption: 'Axe de roulage ~335°–155° · Face baie OSO (~245°) · Kervennec ENE (~65°)',
    questions: [
      {
        id: 'q1',
        title: 'Question 1 · Qualification de la direction du vent (Axe plage ~335° / 155°)',
        tag: 'Cycle 2 & Balise Winds-Up',
        description: 'Souhaites-tu afficher un indicateur automatique sur l’orientation du vent par rapport à l’axe de la plage ?',
        type: 'radio',
        placeholder: 'Précision de Jérôme sur les secteurs favorables / défavorables (ex. SSE vs NNO, limites en degrés)…',
        options: [
          {
            id: 'opt_a',
            label: 'Option A (Complète) · 3 badges : Travers mer / Dans l’axe / Vent de terre',
            detail: 'Travers mer optimal (OSO/O/SO), Dans l’axe de plage (NNO/SSE) et Vent de terre (NE/E/ESE).',
          },
          {
            id: 'opt_b',
            label: 'Option B (Simplifiée) · Alerte uniquement si Vent de terre ou Dans l’axe',
            detail: 'Aucun badge quand c’est travers mer, alerte seulement sur secteurs délicats.',
          },
          {
            id: 'opt_c',
            label: 'Option C · Garder uniquement les nœuds et la boussole brute',
            detail: 'Pas de qualification automatique, juste la direction cardinale (NE, OSO…) et la vitesse.',
          },
        ],
      },
      {
        id: 'q2',
        title: 'Question 2 · Gestion du vent de terre (secteur NE / ENE / E / ESE via Kervennec)',
        tag: 'Dévente & Turbulence',
        description: 'Par vent d’Est / Nord-Est au-dessus de Kervennec et de la dune, l’air est souvent plus irrégulier devant l’école. Comment l’outil doit-il réagir ?',
        type: 'radio',
        placeholder: 'Commentaire de Jérôme (ex. seuil minimum réel par secteur NE/E vs O/OSO)…',
        options: [
          {
            id: 'opt_a',
            label: 'Option A · Alerte visuelle orange informative uniquement',
            detail: 'Affiche « Vent de terre : déventes possibles devant l’école » sans modifier le verdict auto.',
          },
          {
            id: 'opt_b',
            label: 'Option B · Verdict « Ouvrir avec réserves » si vent faible (< 10–11 nds)',
            detail: 'Évite les séances poussives lorsque le vent est faible par secteur de terre.',
          },
          {
            id: 'opt_c',
            label: 'Option C · Aucune règle particulière sur le vent de terre',
            detail: 'Je décide au cas par cas sur place.',
          },
        ],
      },
      {
        id: 'q3',
        title: 'Question 3 · Écart géographique entre Balise Pentrez (Spot 66) et École Lestrevet (~3–4 km)',
        tag: 'Balise vs Terrain',
        description: 'La balise Winds-Up Spot 66 est à Pentrez (Nord) et AROME est centré au milieu (Lieue de Grève). Quelles actions veux-tu activer ? (plusieurs choix possibles)',
        type: 'checkbox',
        placeholder: 'Constat habituel de Jérôme entre le vent affiché à Pentrez et le vent réel à Lestrevet…',
        options: [
          {
            id: 'opt_1',
            label: 'Choix 1 · Ajouter au REX : « Vent Lestrevet vs Balise Pentrez (identique / + faible / + fort) »',
            detail: 'Un clic rapide en fin de séance pour objectiver les écarts entre les deux bouts de baie.',
          },
          {
            id: 'opt_2',
            label: 'Choix 2 · Recaler le point AROME exactement face à l’école à Lestrevet Sud',
            detail: 'Déplace la coordonnée de prévision du milieu de la Lieue de Grève vers le parking de Lestrevet.',
          },
          {
            id: 'opt_3',
            label: 'Choix 3 · Garder le point central actuel (Lieue de Grève)',
            detail: 'Représentatif de l’ensemble de la piste entre Lestrevet et Pentrez.',
          },
        ],
      },
      {
        id: 'q4',
        title: 'Question 4 · Découpage en 3 zones pour l’Étalonnage GPS (Onglet 7) & Bâches',
        tag: 'Étalonnage GPS',
        description: 'Lors des relevés GPS au bord de l’eau, la pente et les bâches varient entre Lestrevet Sud, la Lieue de Grève et Pentrez Nord.',
        type: 'radio',
        placeholder: 'Remarques sur les zones de bâches récurrentes, ruissellements ou cailloux…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Option A (Recommandée) · Classement auto en 3 zones + largeur exploitable',
            detail: 'Identifie Lestrevet / Lieue de Grève / Pentrez d’après le GPS et calcule la largeur utile.',
          },
          {
            id: 'opt_b',
            label: 'Option B · Enregistrer uniquement l’étiquette de zone',
            detail: 'Sert uniquement à filtrer les stats et localiser les bâches par secteur.',
          },
          {
            id: 'opt_c',
            label: 'Option C · Garder un étalonnage global unique',
            detail: 'Pas de découpage en 3 secteurs.',
          },
        ],
      },
      {
        id: 'q5',
        title: 'Question 5 · Impact de la houle de face (secteur OSO ~245°) sur la bande de roulage',
        tag: 'Marées & Houle',
        description: 'La baie s’ouvre plein OSO (~245°). Une houle frontale réduit plus vite la largeur sèche qu’une houle de NO abritée par Crozon.',
        type: 'radio',
        placeholder: 'Hauteur ou période de houle à partir de laquelle tu réduis ou décales les séances…',
        options: [
          {
            id: 'opt_a',
            label: 'Option A · Alerte Cycle 2 dès houle frontale (SO/OSO/O) ≥ 1,2 m',
            detail: 'Signale un « Jet de rive important » à surveiller en marée montante.',
          },
          {
            id: 'opt_b',
            label: 'Option B · Marge indicative (+10 à +15 cm sur le seuil L) si houle ≥ 1,5 m',
            detail: 'Propose automatiquement une marge de sécurité quand ça pousse frontalement.',
          },
          {
            id: 'opt_c',
            label: 'Option C · Laisser uniquement les chiffres bruts de houle dans le tableau météo',
            detail: 'Aucune alerte ni marge automatique sur la houle.',
          },
        ],
      },
      {
        id: 'q6',
        title: 'Question 6 · Mini-schéma visuel « Axe de plage (335°–155°) + Flèche du vent »',
        tag: 'Ergonomie Terrain',
        description: 'Souhaites-tu intégrer un petit repère visuel montrant le trait de côte réel avec la flèche du vent en direct superposée ?',
        type: 'radio',
        placeholder: 'Autre idée ou besoin terrain suggéré par le plan…',
        options: [
          {
            id: 'opt_a',
            label: 'Option A · Oui, directement dans l’encart Winds-Up en Cycle 2',
            detail: 'Lecture instantanée de l’angle vent/plage juste avant de gréer.',
          },
          {
            id: 'opt_b',
            label: 'Option B · Oui, plutôt dans Étalonnage GPS / Statistiques',
            detail: 'Utile pour l’analyse mais pas nécessaire sur l’écran du jour.',
          },
          {
            id: 'opt_c',
            label: 'Option C · Non, la flèche actuelle et la direction cardinale suffisent',
            detail: 'Pas besoin d’ajouter de schéma supplémentaire.',
          },
        ],
      },
    ],
  },
  'note-ergonomie-terrain-doublons': {
    noteId: 'note-ergonomie-terrain-doublons',
    title: 'Revue · Ergonomie Terrain & Simplification (Vue Jérôme)',
    subtitle: '5 points de simplification à arbitrer ensemble après premier usage sur le terrain',
    accentColor: '#0284c7',
    closedByDefault: true,
    contextTitle: '📱 Pourquoi passer ces 5 points en revue ?',
    contextBullets: [
      'Plusieurs informations (PM/BM, vent texte, exports CSV, réglages) se répètent encore entre le haut et le bas des écrans.',
      'Sur smartphone à la plage, Jérôme a besoin d’accéder très vite à la balise en direct et aux créneaux/inscrits du jour.',
      'Ce questionnaire permet de cocher ensemble ce qu’on simplifie, ce qu’on déplace et ce qu’on garde tel quel.',
    ],
    questions: [
      {
        id: 'q1',
        title: 'Point 1 · Ordre d’affichage sur l’écran principal (Cycle 2)',
        tag: 'Priorité Mobile',
        description: 'Aujourd’hui, il faut descendre sous la carte Marées, le calendrier du mois, Windguru et 2 graphiques avant de voir les créneaux du jour.',
        type: 'radio',
        placeholder: 'Ordre idéal souhaité par Jérôme sur son téléphone…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Option A · Remonter la Balise live + Créneaux du jour en haut (Calendrier compact ou repliable)',
            detail: 'Accès immédiat aux séances et inscrits du jour dès l’ouverture de l’application.',
          },
          {
            id: 'opt_b',
            label: 'Option B · Garder le calendrier tout en haut mais le rendre repliable en 1 clic',
            detail: 'Permet de masquer le mois complet quand on travaille uniquement sur aujourd’hui/demain.',
          },
          {
            id: 'opt_c',
            label: 'Option C · Garder l’ordre actuel',
            detail: 'Aucun changement sur l’ordre d’affichage en Cycle 2.',
          },
        ],
      },
      {
        id: 'q2',
        title: 'Point 2 · Doublons PM/BM, textes vent et bas de page Cycle 2',
        tag: 'Allègement Écran',
        description: 'PM/BM apparaît 3 fois, les exports mensuels (TableView, Marnage, 2 CSV) sont en double en Cycle 1 et Cycle 2, et fmin est isolé en bas de Cycle 2.',
        type: 'checkbox',
        placeholder: 'Autres éléments visuels jugés inutiles ou redondants…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Supprimer les répétitions PM/BM + lignes texte vent redondantes sous les graphiques',
            detail: 'Les courbes et Windguru + la carte du haut suffisent.',
          },
          {
            id: 'opt_b',
            recommended: true,
            label: 'Alléger le bas de Cycle 2 (retirer le 2e Export CSV, les Alertes fixes et les Règles répétées)',
            detail: 'Division par 2 de la hauteur de page sur mobile.',
          },
          {
            id: 'opt_c',
            recommended: true,
            label: 'Rapatrier le réglage « Séances minimum (fmin) » avec tous les autres Réglages',
            detail: 'Tous les paramètres du moteur réunis au même endroit.',
          },
          {
            id: 'opt_d',
            label: 'Compacter la grande carte « Marées du jour » tout en haut',
            detail: 'Affiche l’essentiel sur 1–2 lignes pour libérer l’écran mobile.',
          },
        ],
      },
      {
        id: 'q3',
        title: 'Point 3 · Lisibilité des boutons sur chaque créneau Cycle 2',
        tag: 'Tactile Smartphone',
        description: '7 boutons sont alignés par créneau (Inscriptions, Maintenir, Décaler, Regrouper, Annuler Vie 2, ↩, REX), et les noms des inscrits sont cachés.',
        type: 'checkbox',
        placeholder: 'Précisions sur les boutons ou informations à voir tout de suite sur le sable…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Afficher les noms des inscrits en résumé direct sur la carte du créneau',
            detail: 'Ex. « Dupont x3, Martin x1 » visible sans ouvrir la fiche.',
          },
          {
            id: 'opt_b',
            recommended: true,
            label: 'Regrouper les actions rares (Décaler / Regrouper / Annuler / ↩) dans un menu « ⚙️ Ajuster »',
            detail: 'Évite les clics accidentels sur Annuler entre deux séances.',
          },
          {
            id: 'opt_c',
            label: 'Afficher le bandeau « SMS clients » une seule fois en haut au lieu de sous chaque créneau',
            detail: 'Allège visuellement les journées où plusieurs créneaux sont ajustés.',
          },
        ],
      },
      {
        id: 'q4',
        title: 'Point 4 · Créneau sur mesure de dernière minute',
        tag: 'Rapidité Terrain',
        description: 'Quand un client appelle le jour même pour un horaire particulier, faut-il pouvoir créer et publier le créneau en 1 seul clic depuis Cycle 2 ?',
        type: 'radio',
        placeholder: 'Cas fréquents rencontrés au téléphone…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Option A · Oui, bouton « Créer & publier directement » depuis Cycle 2',
            detail: 'Le créneau apparaît immédiatement en Cycle 2 prêt pour l’inscription.',
          },
          {
            id: 'opt_b',
            label: 'Option B · Garder la validation séparée Cycle 1 → Cycle 2',
            detail: 'Sécurité pour éviter toute publication involontaire.',
          },
        ],
      },
    ],
  },
  'note-axes-amelioration': {
    noteId: 'note-axes-amelioration',
    title: 'QCM · Ajustements Horaires (C1 H−48h) & Options Potentielles Cycle 2',
    subtitle: 'Arbitrer l’ajustement horaire Cycle 1 avant H−48h et les options Cycle 2 face au couplage avec l’outil de réservation',
    accentColor: '#6366f1',
    contextTitle: '⚙️ Contraintes de couplage avec le futur outil de réservation',
    contextBullets: [
      'Identifiant de créneau : aujourd’hui, un créneau est identifié par Date + Heure de début. Changer l’heure après publication vers la billetterie risque de créer un doublon ou de perdre la remontée des réservations si l’outil externe n’utilise pas un identifiant technique fixe.',
      'Cas des inscrits : dès ≥ 1 client inscrit, modifier l’heure impose de prévenir chaque participant (email/SMS auto) et de gérer les refus.',
      'Sécurité planning : tout décalage doit être bloqué s’il chevauche une autre séance active du même moniteur, et verrouillé à l’approche du départ (H−48h en C1).',
      'Tes réponses valident le fonctionnement en pré-production (ajustement C1 jusqu’à H−48h si 0 inscrit) et orientent le cahier des charges du futur prestataire.',
    ],
    questions: [
      {
        id: 'q1',
        title: 'Question 1 (Regroupement) · Pertinence terrain vs logistique de communication',
        tag: 'Option · Regroupement',
        description: 'Dans ta pratique à Lestrevet, déplacer manuellement des clients d’un créneau vers un autre t’est-il vraiment utile sachant qu’il faut prévenir chaque client (appel/SMS) et gérer ceux qui ne peuvent pas au nouvel horaire ?',
        type: 'radio',
        placeholder: 'Combien de fois par saison ce cas arrive-t-il vraiment ? Comment le gères-tu aujourd’hui par téléphone ?',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Non prioritaire · Trop lourd en communication sans SMS automatisés',
            detail: 'On laisse l’option de côté pour le moment ; un simple appel au cas par cas suffit.',
          },
          {
            id: 'opt_b',
            label: 'Utile uniquement une fois l’outil de réservation & SMS branché',
            detail: 'Pertinent seulement si la future billetterie automatise l’envoi de proposition/confirmation aux clients.',
          },
          {
            id: 'opt_c',
            label: 'Indispensable dès maintenant · Je regroupe souvent deux petits créneaux',
            detail: 'Tu souhaites absolument disposer d’un bouton de regroupement même avec gestion téléphonique manuelle.',
          },
        ],
      },
      {
        id: 'q2',
        title: 'Question 2 (Regroupement) · Logistique de communication & préavis client',
        tag: 'Organisation & Préavis',
        description: 'Si le regroupement devait être utilisé, comment sécuriser l’information auprès des clients inscrits sur le créneau déplacé ?',
        type: 'radio',
        placeholder: 'Délai minimum acceptable avant la séance (la veille 18h, J-2, matin même…) et mode de contact préféré…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'La veille au soir maximum (J-1) · Avec accord explicite de chaque client',
            detail: 'Aucun regroupement surprise le jour J : chaque client valide le nouvel horaire ou est reporté/annulé.',
          },
          {
            id: 'opt_b',
            label: 'Uniquement via SMS auto du futur prestataire de réservation',
            detail: 'L’application n’autorise pas le regroupement tant que l’outil externe ne sait pas notifier et obtenir confirmation.',
          },
          {
            id: 'opt_c',
            label: 'Gestion libre par téléphone · L’outil sert juste de pense-bête interne',
            detail: 'Jérôme appelle les inscrits au cas par cas et met juste l’application à jour.',
          },
        ],
      },
      {
        id: 'q3',
        title: 'Question 3 (Regroupement) · Sécurisation du planning, jauge & clients qui refusent',
        tag: 'Règles de Calcul & Stats',
        description: 'Quelles règles strictes faudrait-il verrouiller pour ne jamais fausser les réservations, la jauge moniteur ni le bilan REX ?',
        type: 'checkbox',
        placeholder: 'Autres cas particuliers rencontrés (groupe UNSS vs particuliers, biplaces, remises commerciales)…',
        options: [
          {
            id: 'opt_1',
            recommended: true,
            label: 'Transfert complet des réservations + blocage strict à 12 / 20 / 24 chars sur le créneau cible',
            detail: 'Interdire la fusion si l’addition dépasse la capacité encadrement ou si la séance a déjà un REX clôturé.',
          },
          {
            id: 'opt_2',
            recommended: true,
            label: 'Traçabilité des refus clients (reporté sur une autre date vs perdu/remboursé)',
            detail: 'Un client qui refuse le nouvel horaire ne doit pas disparaître des statistiques ni gonfler faussement les pertes météo.',
          },
          {
            id: 'opt_3',
            label: 'Distinction claire dans les stats entre « créneau regroupé » et « créneau annulé »',
            detail: 'Ne pas compter un créneau fusionné comme une perte de roulage si les pilotes ont finalement roulé à l’autre horaire.',
          },
        ],
      },
      {
        id: 'q4',
        title: 'Question 4 (Décaler en Cycle 2) · Pertinence réelle vs risques de couplage réservation',
        tag: 'Option · Décaler Cycle 2',
        description: 'Une fois un créneau validé « À publier » en Cycle 1 (donc ouvert à la réservation), as-tu vraiment besoin de décaler son heure de ±15 à ±45 min en Cycle 2, sachant que le changement d’heure complique la synchro avec l’application de réservation ?',
        type: 'radio',
        placeholder: 'Dans quels cas exacts décales-tu une séance déjà ouverte (marée/surcote, retard vent, groupe) ? À quelle fréquence ?',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Pas nécessaire · On ajuste avant publication en Cycle 1, ensuite l’heure reste fixe',
            detail: 'Zéro risque de désynchronisation avec l’outil de réservation ni de confusion horaire avec les clients.',
          },
          {
            id: 'opt_b',
            label: 'Utile uniquement s’il n’y a AUCUN inscrit (0 char réservé)',
            detail: 'Permet d’ajuster une plage encore vide en amont sans toucher à aucune réservation client ni SMS.',
          },
          {
            id: 'opt_c',
            label: 'Utile même avec inscrits, une fois l’outil de réservation & SMS branché',
            detail: 'À réactiver uniquement si le futur outil de réservation accepte la mise à jour horaire par ID unique et notifie automatiquement les inscrits.',
          },
        ],
      },
      {
        id: 'q5',
        title: 'Question 5 (Décaler en Cycle 2) · Garde-fous techniques à trancher si on le réactive',
        tag: 'Sécurité Planning & API',
        description: 'Si tu trouves l’option « Décaler » pertinente et qu’on la réactive plus tard, quels garde-fous obligatoires faut-il imposer ?',
        type: 'checkbox',
        placeholder: 'Précisions sur le délai limite (ex. J-1 18h), l’amplitude max (±30 min ?) ou le fonctionnement avec le futur outil de résa…',
        options: [
          {
            id: 'opt_1',
            recommended: true,
            label: 'Blocage automatique si chevauchement avec la séance suivante du même moniteur',
            detail: 'Empêche techniquement de décaler 14h00–15h00 de +45 min si Jérôme encadre déjà à 15h15.',
          },
          {
            id: 'opt_2',
            recommended: true,
            label: 'Verrou si le futur outil de réservation ne gère pas la mise à jour par ID immuable',
            detail: 'Empêche qu’un décalage crée un doublon ou casse la remontée des inscrits entre les deux applications.',
          },
          {
            id: 'opt_3',
            recommended: true,
            label: 'Délai limite avant séance (ex. J-1 max) et alerte SMS / confirmation si ≥ 1 inscrit',
            detail: 'Aucun décalage surprise de dernière minute sans traçabilité de l’accord client.',
          },
        ],
      },
      {
        id: 'q6',
        title: 'Question 6 (Ajustement Cycle 1 jusqu’à H−48h) · Cas des créneaux déjà validés « À publier »',
        tag: 'Cycle 1 · Couplage Résa',
        description: 'En Cycle 1, jusqu’à 48h avant le début de la séance, comment veux-tu gérer les boutons −15m / +15m / 🕒 Ajuster quand le créneau est déjà validé « À publier » ?',
        type: 'radio',
        placeholder: 'Précision de Jérôme (ex. pourquoi tu as parfois besoin de recaler un créneau en amont après validation)…',
        options: [
          {
            id: 'opt_a',
            recommended: true,
            label: 'Choix A (Actuel · Recommandé) · Autorisé jusqu’à H−48h tant qu’il y a 0 inscrit',
            detail: 'Souple sur les créneaux encore vides avant H−48h, puis verrouillé automatiquement dès ≥ 1 inscrit ou à moins de 48h.',
          },
          {
            id: 'opt_b',
            label: 'Choix B · Autorisé jusqu’à H−48h même avec inscrits (si futur outil gère ID fixe + notif auto)',
            detail: 'Implique que la future billetterie supporte la mise à jour horaire par identifiant immuable et prévienne les clients par SMS/email.',
          },
          {
            id: 'opt_c',
            label: 'Choix C (Strict) · Figé dès « À publier » (et bloqué à H−48h même avant publication)',
            detail: 'On ajuste uniquement avant de cliquer « À publier », ou on annule la publication vide via ↩ pour corriger.',
          },
        ],
      },
      {
        id: 'q7',
        title: 'Question 7 (Ajustement Cycle 1) · Seuil H−48h & garde-fous techniques à confirmer',
        tag: 'Sécurité Planning & Délai',
        description: 'Le blocage automatique à H−48h avant l’heure exacte de la séance et les protections techniques ci-dessous te conviennent-ils ?',
        type: 'checkbox',
        placeholder: 'Autre délai limite souhaité (ex. J−3, 72h, 24h) ou remarque sur le calcul heure de début…',
        options: [
          {
            id: 'opt_1',
            recommended: true,
            label: 'Verrou exact à H−48h avant le début de la séance (heure locale plage)',
            detail: 'Ex. séance samedi 14h00 modifiable jusqu’au jeudi 14h00 pile, puis cadenas explicite affiché.',
          },
          {
            id: 'opt_2',
            recommended: true,
            label: 'Blocage automatique si l’ajustement chevauche une autre séance active du même jour',
            detail: 'Empêche de superposer deux horaires du même moniteur.',
          },
          {
            id: 'opt_3',
            recommended: true,
            label: 'Maintenir le verrou dès ≥ 1 inscrit tant que le futur outil de réservation n’a pas d’ID fixe',
            detail: 'Évite tout doublon ou désynchronisation client entre notre outil et la billetterie externe.',
          },
        ],
      },
      {
        id: 'q8',
        title: 'Question 8 (Parc Matériel) · Nombre de chars monoplaces / biplaces & pertinence d’une limite de blocage',
        tag: 'Parc Chars · Blocage',
        description: 'Aujourd’hui, l’appli applique uniquement le plafond d’encadrement (12 chars/moniteur, 20 avec CQP, 24 avec 2e diplômé) sans gérer le parc matériel. Combien as-tu de chars monoplaces et biplaces (doubles) au club, et est-il pertinent d’ajouter une limite de blocage parc dans l’appli ?',
        type: 'radio',
        placeholder: 'Indique ici ton nombre exact de chars monoplaces et de chars biplaces (doubles) disponibles au club…',
        options: [
          {
            id: 'opt_a',
            label: 'Non nécessaire · Garder uniquement la limite d’encadrement (12 / 20 / 24 chars)',
            detail: 'Pas besoin de blocage sur le parc matériel (ni de gestion des chars en panne) dans l’application.',
          },
          {
            id: 'opt_b',
            label: 'Oui · Alerte visuelle simple si le parc mono ou biplace est dépassé (sans bloquer)',
            detail: 'Prévient Jérôme en cas de dépassement du parc réel tout en laissant la main sur la saisie.',
          },
          {
            id: 'opt_c',
            label: 'Oui · Blocage strict sur le parc réel (plafond total et/ou limite biplaces)',
            detail: 'Interdit d’engager plus de monoplaces ou de biplaces que le parc effectivement disponible au club.',
          },
        ],
      },
      {
        id: 'q9',
        title: 'Question 9 (Heures Moniteur) · Besoin réel, périmètre des heures & format souhaité',
        tag: 'Heures Moniteur · Saison',
        description: 'L’appli enregistre déjà les horaires réels de chaque séance effectuée et les moniteurs (Jérôme + 2e moniteur Youenn/Katleen). Qu’est-ce qui te serait vraiment utile pour suivre les heures moniteur ?',
        type: 'checkbox',
        placeholder: 'Précise si besoin : durée du forfait prépa/rangement, saisonniers concernés (Youenn, Katleen…), période (semaine/mois) ou besoin comptable…',
        options: [
          {
            id: 'opt_1',
            recommended: true,
            label: 'Comptage automatique des heures estran (face stagiaires) par moniteur',
            detail: 'Calculé directement depuis les séances marquées « Effectuée » (Jérôme, Youenn, Katleen) sans aucune ressaisie.',
          },
          {
            id: 'opt_2',
            label: 'Ajouter un forfait préparation / rangement / convoyage (ou saisie libre atelier)',
            detail: 'Ex. +30 min par séance ou par journée roulée, et/ou possibilité d’ajouter des heures d’entretien matériel.',
          },
          {
            id: 'opt_3',
            label: 'Option « Présence / déplacement maintenu » en cas d’annulation météo sur place',
            detail: 'Permet de compter quand même les heures d’un moniteur renfort s’il s’est déplacé sur la plage avant annulation.',
          },
          {
            id: 'opt_4',
            label: 'Export mensuel / hebdomadaire prêt pour la paie ou le comptable (Excel / PDF)',
            detail: 'En plus du récapitulatif affiché à l’écran dans les statistiques.',
          },
          {
            id: 'opt_5',
            label: 'Pas prioritaire / pas besoin dans l’appli pour l’instant',
            detail: 'Tu gères déjà les heures autrement et préfères garder l’application concentrée sur la planification et les marées.',
          },
        ],
      },
    ],
  },
};
