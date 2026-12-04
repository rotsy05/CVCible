import { GENERATION_TYPES } from '../shared/constants.js';

// --- Profile & job formatting ---

function formatProfile(profile) {
  if (!profile) return 'Aucun profil disponible.';

  const parts = [];

  if (profile.firstName || profile.lastName) {
    parts.push(`Nom: ${profile.firstName || ''} ${profile.lastName || ''}`.trim());
  }
  if (profile.email) parts.push(`Email: ${profile.email}`);
  if (profile.phone) parts.push(`Téléphone: ${profile.phone}`);
  if (profile.city) parts.push(`Ville: ${profile.city}`);
  if (profile.summary) parts.push(`Résumé: ${profile.summary}`);

  if (profile.experiences?.length) {
    parts.push('\n=== EXPÉRIENCES SAISIES MANUELLEMENT ===');
    profile.experiences.forEach((exp) => {
      let line = `- ${exp.title || ''} chez ${exp.company || ''} (${exp.startDate || ''} - ${exp.endDate || 'présent'}): ${exp.description || ''}`;
      if (exp.comment) line += ` [NOTE UTILISATEUR: ${exp.comment}]`;
      parts.push(line);
    });
  }

  if (profile.projects?.length) {
    parts.push('\n=== PROJETS SAISIS MANUELLEMENT ===');
    profile.projects.forEach((proj) => {
      let line = `- ${proj.name || ''} | ${proj.context || ''}: ${proj.description || ''}`;
      if (proj.comment) line += ` [NOTE UTILISATEUR: ${proj.comment}]`;
      parts.push(line);
    });
  }

  if (profile.education?.length) {
    parts.push('\n=== FORMATIONS SAISIES MANUELLEMENT ===');
    profile.education.forEach((edu) => {
      let line = `- ${edu.degree || ''} à ${edu.school || ''} (${edu.year || ''})`;
      if (edu.comment) line += ` [NOTE UTILISATEUR: ${edu.comment}]`;
      parts.push(line);
    });
  }

  if (profile.skills?.length) {
    parts.push(`\nCompétences: ${profile.skills.join(', ')}`);
  }

  if (profile.languages?.length) {
    parts.push('Langues:');
    profile.languages.forEach((l) => parts.push(`- ${l.language}: ${l.level}`));
  }

  if (profile.rawCv) parts.push(`\n=== CV BRUT IMPORTÉ ===\n${profile.rawCv}`);

  return parts.join('\n');
}

function formatJob(job) {
  if (!job) return 'Aucune offre disponible.';
  const parts = [
    `Poste: ${job.title || 'Non spécifié'}`,
    `Entreprise: ${job.company || 'Non spécifiée'}`,
    `Lieu: ${job.location || 'Non spécifié'}`,
    `Type de contrat: ${job.contractType || 'Non spécifié'}`,
  ];
  if (job.siteName) parts.push(`Source: ${job.siteName}`);
  parts.push(`Description:\n${job.description || 'Aucune description'}`);
  return parts.join('\n');
}

// --- Shared prompt blocks ---

const DATA_SOURCES_PREAMBLE = `Tu reçois DEUX sources de données sur le candidat :
1. Des CHAMPS STRUCTURÉS saisis manuellement (expériences, formations, projets, compétences, etc.)
2. Un CV BRUT importé (texte extrait d'un PDF)
Tu DOIS exploiter les DEUX sources. Les données manuelles sont PRIORITAIRES en cas de conflit. Si un élément apparaît dans les champs manuels mais PAS dans le CV brut, tu DOIS quand même l'inclure.
Si un élément a une [NOTE UTILISATEUR], tiens-en compte pour la rédaction de cet élément.`;

// --- System prompts ---

const CV_PROMPT = `Tu es un expert en rédaction de CV professionnels en français, spécialisé dans le tailoring de CV pour des offres spécifiques.

${DATA_SOURCES_PREAMBLE}

CONTRAINTE ABSOLUE — REMPLIR EXACTEMENT UNE PAGE A4 :
Le CV sera rendu en HTML puis imprimé en PDF sur une page A4 (marges 10mm, police 10.5pt, interligne 1.45).
L'en-tête (nom + contact) est ajouté automatiquement et occupe ~3 lignes. Tu disposes d'environ 50 lignes imprimées.

OBJECTIF : la page doit être PLEINE sans déborder. Un CV qui ne remplit pas la page est aussi mauvais qu'un CV de 2 pages.

STRATÉGIE D'ADAPTATION :
1. D'abord, inclure TOUS les éléments du candidat (expériences, projets, formations, engagements, etc.) avec 2 puces chacun.
2. Compter mentalement les lignes. Si ça dépasse ~50 lignes, réduire à 1 puce par élément et raccourcir les puces.
3. Si ça ne dépasse pas ~50 lignes, ENRICHIR le contenu : ajouter des détails aux puces (contexte, méthodes, résultats, technologies), développer le profil en 3-4 phrases, ajouter des spécialisations dans la formation, développer les descriptions.
4. L'objectif est d'utiliser le MAXIMUM d'espace disponible. Ne jamais laisser de blanc inutile en bas de page.

CONTRAINTES SUPPLÉMENTAIRES :
- NE PAS inclure le nom, prénom, email, téléphone ou ville. L'en-tête est géré automatiquement. Commence DIRECTEMENT par ## Profil.
- INCLURE TOUS LES ÉLÉMENTS du candidat : ne supprimer aucune section, expérience, projet ou engagement. Adapter la longueur des puces pour tout faire tenir, pas le nombre d'éléments.
- Ne JAMAIS répéter une information (pas de compétence en double entre sections).
- TAILORING SUBTIL ET NATUREL : ne jamais copier-coller les termes de l'offre. Utiliser des synonymes et reformuler. Le recruteur doit sentir que le profil correspond naturellement, sans impression de copier-coller. Mettre en avant par la SUBSTANCE, pas les mots-clés.
- EXPLOITER LE CV BRUT : en extraire toutes les sections, expériences, projets, engagements, certifications. Conserver la structure et les sections du CV brut.

STRUCTURE DES SECTIONS :

Commence toujours par :

## Profil
Orienté poste. Longueur selon la stratégie ci-dessus.

## Formation
**Diplôme** — Établissement | Années. INCLURE toutes les formations.

Ensuite, inclure TOUTES les sections présentes dans le profil du candidat, ordonnées par pertinence pour l'offre. Les sections typiques incluent mais ne se limitent pas à :
- Expériences professionnelles
- Projets techniques
- Engagement & Leadership / Vie associative / Bénévolat
- Toute autre section du CV brut

Terminer toujours avec :

## Compétences
Une ligne par catégorie. Ex: **Programmation** : Python, MATLAB | **Outils** : Git, CATIA

## Langues
Une seule ligne. Ex: Français (maternelle), Anglais (courant)

Réponds UNIQUEMENT avec le Markdown du CV. Aucun commentaire. NE PAS inclure de titre # avec le nom.`;

const COVER_LETTER_PROMPT = `Tu es un expert en rédaction de lettres de motivation en français. Tu rédiges des lettres percutantes, authentiques et convaincantes.

${DATA_SOURCES_PREAMBLE}

CONTRAINTES STRICTES :
- NE PAS inclure de ligne "Objet :" ou "**Objet :**". L'objet est géré automatiquement par le système.
- NE PAS inclure le nom, email, téléphone ou adresse du candidat. L'en-tête est géré automatiquement.
- NE PAS inclure de signature avec coordonnées à la fin. Le nom est ajouté automatiquement. Termine simplement par la formule de politesse.
- Commence DIRECTEMENT par "Madame, Monsieur,".

STRUCTURE :
1. ACCROCHE (1 paragraphe) : Présentation du candidat et de sa candidature. Doit être engageante et spécifique au poste.
2. MOTIVATION POUR L'ENTREPRISE (1 paragraphe) : Pourquoi cette entreprise et ce poste en particulier. Montrer une compréhension du secteur et des enjeux, pas juste paraphraser l'annonce.
3. ADÉQUATION PROFIL-POSTE (2 paragraphes) : Lier concrètement les expériences et compétences du candidat aux missions du poste. Utiliser des exemples précis tirés du parcours. Chaque paragraphe doit avoir un fil conducteur clair.
4. CONCLUSION (1 paragraphe) : Disponibilité, envie d'échanger, ouverture.
5. FORMULE DE POLITESSE : Classique et professionnelle.

QUALITÉ RÉDACTIONNELLE :
- Chaque paragraphe doit s'enchaîner naturellement avec le suivant, avec des transitions fluides.
- Éviter les formulations génériques et bateaux. Être spécifique et concret.
- Ne pas répéter "amélioration continue" ou d'autres mots-clés de l'offre à chaque paragraphe. Varier le vocabulaire.
- Le ton doit être professionnel mais personnel, pas robotique.
- La lettre doit donner l'impression que le candidat a réfléchi à sa candidature, pas qu'il a copié-collé un modèle.

Réponds UNIQUEMENT avec le contenu de la lettre. Aucun commentaire, aucune introduction.`;

const MESSAGE_PROMPT = `Tu es un expert en communication professionnelle en français. Génère un court message de candidature (150-250 mots) pour accompagner une candidature en ligne ou être envoyé via la plateforme.

${DATA_SOURCES_PREAMBLE}

Le message doit être direct, engageant et professionnel. Réponds uniquement avec le message, sans commentaires.`;

// --- Public API ---

const SYSTEM_PROMPTS = {
  [GENERATION_TYPES.CV]: CV_PROMPT,
  [GENERATION_TYPES.COVER_LETTER]: COVER_LETTER_PROMPT,
  [GENERATION_TYPES.MESSAGE]: MESSAGE_PROMPT,
};

export function buildPrompt(type, profile, job, options = {}) {
  let system = SYSTEM_PROMPTS[type] || SYSTEM_PROMPTS[GENERATION_TYPES.CV];

  if (options.includePhoto && type === GENERATION_TYPES.CV) {
    system = system
      .replace('environ 50 lignes', 'environ 47 lignes (une photo est incluse dans l\'en-tête)')
      .replace(/~50 lignes/g, '~47 lignes');
  }

  const userMessage = `Voici le profil du candidat:\n${formatProfile(profile)}\n\nVoici l'offre d'emploi:\n${formatJob(job)}`;
  return { system, userMessage };
}
