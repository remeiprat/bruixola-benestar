export type PillarId = 'relacions' | 'salut' | 'ment' | 'entorn';

export type FactorId =
  | 'vincles_suport'
  | 'interaccions_apats'
  | 'son_reparador'
  | 'activitat_fisica'
  | 'alimentacio_mediterrania'
  | 'gratitud_psicologia'
  | 'sentit_aprenentatge'
  | 'natura_espais_verds'
  | 'us_conscient_xarxes';

export type EvidenceStrength = 'molt-alta' | 'alta' | 'mitjana-alta' | 'mitjana';

export interface EvidenceCitation {
  label: string;
  url: string;
}

export interface MicroHabitTemplate {
  id: string;
  factorId: FactorId;
  title: string;
  cue: string;
}

export interface WellbeingFactor {
  id: FactorId;
  pillarId: PillarId;
  name: string;
  shortName: string;
  /** Higher weight breaks ties during priority selection based on the report's hierarchy */
  evidencePriorityRank: number;
  questionPrompt: string;
  lowAnchor: string;
  highAnchor: string;
  evidenceSummary: string;
  effectSizeLabel: string;
  causalSupport: string;
  strength: EvidenceStrength;
  strengthLabel: string;
  caveats: string;
  citations: EvidenceCitation[];
  microHabits: MicroHabitTemplate[];
}

export interface WellbeingPillar {
  id: PillarId;
  name: string;
  shortName: string;
  description: string;
  accentHex: string;
  softBgClass: string;
  badgeClass: string;
}

export interface ContextEvidenceCard {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  keyData: string;
  citations: EvidenceCitation[];
}

export interface MagnitudeComparisonRow {
  factor: string;
  effect: string;
  direction: string;
  strength: string;
  citationLabel: string;
  citationUrl: string;
}

export interface ActiveHabit {
  id: string;
  templateId?: string;
  factorId: FactorId;
  title: string;
  cue: string;
  createdAt: string;
}

export interface AssessmentRecord {
  completedAt: string;
  scores: Record<FactorId, number>;
}

export interface DailyCheckIn {
  /** Local ISO date string YYYY-MM-DD */
  date: string;
  /** 1 to 5 */
  mood: number;
  /** 1 to 5 */
  energy: number;
  /** IDs of ActiveHabit completed on this date */
  completedHabitIds: string[];
  /** Optional 1-line reflection or gratitude note */
  note: string;
  updatedAt: string;
}

export interface DailyReminderConfig {
  enabled: boolean;
  /** 0 = Diumenge ... 6 = Dissabte */
  daysOfWeek: number[];
  /** Format "HH:MM" (24h) */
  time: string;
  message: string;
}

export interface WeeklyReminderConfig {
  enabled: boolean;
  /** 0 = Diumenge ... 6 = Dissabte */
  dayOfWeek: number;
  /** Format "HH:MM" (24h) */
  time: string;
  message: string;
}

export interface ReminderSettings {
  daily: DailyReminderConfig;
  weekly: WeeklyReminderConfig;
  browserNotificationsEnabled: boolean;
  updatedAt: string;
}

export type AnalyticsDisplayMode = 'visual' | 'standard' | 'detailed';

export interface ArchivedHabitInfo {
  title: string;
  factorId: FactorId;
}

export interface WellbeingAppState {
  schemaVersion: 1;
  assessment: AssessmentRecord | null;
  assessmentHistory?: AssessmentRecord[];
  activeHabits: ActiveHabit[];
  habitHistory?: Record<string, ArchivedHabitInfo>;
  habitsUpdatedAt?: string;
  checkIns: Record<string, DailyCheckIn>;
  reminders?: ReminderSettings;
  analyticsDisplayMode?: AnalyticsDisplayMode;
  onboardingCompleted: boolean;
}

export type DriveSyncStatus =
  | 'unconfigured'
  | 'disconnected'
  | 'connecting'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'needs-reconnect'
  | 'error';

export interface DriveSyncMetadata {
  enabled: boolean;
  fileId: string | null;
  webViewLink: string | null;
  lastSyncedAt: string | null;
}

export type AppTab = 'avui' | 'pla' | 'progres' | 'evidencia';
