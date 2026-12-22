export type PipelineStage = 
  | 'R0 - Prospect' 
  | 'R0-R1 - Découverte' 
  | 'R1 - Audit patrimonial' 
  | 'R1-R2 - Stratégie définie' 
  | 'R2 - Recommandation proposée' 
  | 'Rsuivi - Suivi patrimonial';

export type TaskStatus = 'pending' | 'completed' | 'na';

// Historique des envois d'email liés à une tâche (rendez-vous)
export interface EmailSendHistory {
  id: string;
  sentAt: string;
  sentTo: string;
  recipient?: string; // Alias affiché dans l'interface
  subject: string;
  status: 'sent' | 'delivered' | 'replied' | 'opened' | 'clicked' | 'bounced' | 'error';
  htmlContent?: string;
  repliedAt?: string;
  replyContent?: string;
  error?: string; // Message d'erreur d'envoi
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  emailHistory?: EmailSendHistory[];
  status: TaskStatus; // 'pending', 'completed', 'na'
  createdAt: string;
  deadline?: string;
  clientId?: string;
  clientName?: string;
  stage?: PipelineStage;
  prospectOrigin?: string; // Origine du prospect (tâche d'enregistrement)
  referrerName?: string; // Personne ayant recommandé le prospect
  documentRequests?: { requestedDocuments?: any[]; [key: string]: any }; // Demande de documents liée
  linkedRecommendationId?: string;
  linkedObjectifId?: string;

  // 📅 TRAÇABILITÉ DES VALIDATIONS
  completedAt?: string; // Date et heure de validation
  completedBy?: string; // CGP qui a validé la tâche
  completionNotes?: string; // Notes de validation

  // Saisie du formulaire de la modale associée (TaskModals.tsx) - email du
  // comptable, notes, cases à cocher, etc. Forme libre selon le type de
  // modale (voir TaskButtonType).
  modalData?: Record<string, any>;
}

// ============= PATRIMOINE =============

// Types pour Actifs Financiers
export type ActifFinancierType = 
  | 'Livret A'
  | 'LDDS'
  | 'LEP'
  | 'Livret jeune'
  | 'Compte courant'
  | 'Assurance-vie'
  | 'PER'
  | 'PERCO'
  | 'PEA'
  | 'Compte-titres'
  | 'Autre';

export type ClauseBeneficiaire = 
  | 'standard'
  | 'conjoint'
  | 'enfants'
  | 'personnalisée';

export interface ActifFinancier {
  id: string;
  name: string;
  value: number;
  color: string;
  type: ActifFinancierType;
  dateOuverture?: string;
  clauseBeneficiaire?: ClauseBeneficiaire;
  clausePersonnalisee?: string;
  
  // 📅 TRAÇABILITÉ
  dateSaisie?: string; // Date de saisie de la donnée
  
  // 👩‍❤️‍👨 DÉTENTION DES BIENS (pour patrimoine financier)
  proprietaire?: 'client' | 'conjoint' | 'indivision'; // Pour régime séparatiste
  natureAcquisition?: 'achat' | 'donation' | 'succession'; // Pour régime communautaire après mariage
  beneficiaire?: 'client' | 'conjoint'; // Bénéficiaire de la donation/succession
}

// Types pour Actifs Immobiliers
// Libellés tels qu'enregistrés en base (ce sont ceux du formulaire)
export type ActifImmobilierType =
  | 'Résidence principale'
  | 'Résidence secondaire'
  | 'Location nue'
  | 'Location meublée'
  | 'SCPI'
  | 'Terrain'
  | 'Autres';

export type RegimeFiscal = 'micro' | 'réel';

export interface ActifImmobilier {
  id: string;
  name: string;
  value: number;
  color: string;
  type: ActifImmobilierType;
  adresse?: string;
  surface?: number;
  dateAcquisition?: string;
  prixAcquisition?: number;
  valeurActuelle?: number;
  loyerMensuel?: number;
  loyerAnnuel?: number;
  regimeLocation?: 'micro' | 'reel'; // Loyers meublés : micro ou réel
  modeOccupation?: 'acquis' | 'location'; // Résidence principale : bien acquis ou loué
  loyerPaye?: number; // Résidence principale louée : loyer annuel payé (charge, pas un revenu)
  autresPrecision?: string;

  // 📅 TRAÇABILITÉ
  dateSaisie?: string; // Date de saisie de la donnée
  
  // 🏠 PATRIMOINE IMMOBILIER - RÉGIME FISCAL
  regimeFiscal?: string; // Régime fiscal applicable (Pinel, Malraux, etc.)
  
  // 👩‍❤️‍👨 DÉTENTION DES BIENS (pour patrimoine immobilier)
  proprietaire?: 'client' | 'conjoint' | 'indivision'; // Pour régime séparatiste
  natureAcquisition?: 'achat' | 'donation' | 'succession'; // Pour régime communautaire après mariage
  beneficiaire?: 'client' | 'conjoint'; // Bénéficiaire de la donation/succession
}

// Types pour Passifs
export type PassifType = 'immobilier' | 'lld' | 'consommation' | 'pension_alimentaire';
export type TypeTaux = 'fixe' | 'variable';

export interface Passif {
  id: string;
  name: string;
  value: number; // Capital restant dû
  color: string;
  type: PassifType;
  linkedActifId?: string;
  linkedActifName?: string;
  
  // Nomenclature complète de l'emprunt
  capitalInitial: number;
  capitalRestantDu?: number;
  tauxEmprunt: number;
  typeTaux?: TypeTaux;
  dateDebut: string;
  dateFin?: string;
  nombreEcheances: number; // Nombre total de mensualités
  echeancesRestantes?: number; // Nombre de mensualités restantes
  modeAmortissement?: 'amortissable' | 'in_fine'; // Mode de remboursement
  echeancesModifiees?: Record<string, number>; // Mensualités modifiées par numéro d'échéance
  mensualite?: number;
  dureeInitiale?: number; // Durée initiale en années
  dureeRestante?: number; // Durée restante en années
}
