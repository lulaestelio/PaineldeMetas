export type ThemeColor = 'navy' | 'forest' | 'indigo' | 'plum';

export type AlarmStatus = 'idle' | 'running' | 'ringing';
export type AlarmMode = 'timer' | 'schedule';

export interface AlarmState {
  id: string;
  label: string;
  mode?: AlarmMode;
  durationSeconds: number;
  endsAt: number | null;
  dailyTimes?: string[];
  lastTriggeredSlot?: string | null;
  ringingTimeLabel?: string;
  status: AlarmStatus;
}

export interface GoalItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface ProfileLink {
  id: string;
  label: string;
  url: string;
  alarm: AlarmState;
}

export interface ModelCard {
  id: string;
  name: string;
  theme: ThemeColor;
  headerAlarm: AlarmState;
  dailyGoals: GoalItem[];
  weeklyGoals: GoalItem[];
  biweeklyGoals: GoalItem[];
  monthlyGoals: GoalItem[];
  profiles: ProfileLink[];
  notes: string;
  minHeight?: number;
}

export interface WarmupDay {
  id: string;
  label: string;
  isExpanded: boolean;
  tasks: GoalItem[];
}

export interface WarmerAccountCard {
  id: string;
  title: string;
  profileLink: ProfileLink;
  dailyGoals: GoalItem[];
  warmupExpanded: boolean;
  warmupDays: WarmupDay[];
  dailyNotes: string;
  minHeight?: number;
}

export interface WarmerColumn {
  id: string;
  title: string;
  theme: ThemeColor;
  accounts: WarmerAccountCard[];
  width?: number;
}

export interface BoardState {
  models: ModelCard[];
  modelsColumnWidth?: number;
  warmerColumns: WarmerColumn[];
}

export interface ActiveTimerModalTarget {
  alarmId: string;
  contextTitle: string;
  currentAlarm: AlarmState;
  allowSchedule?: boolean;
}
