import {
  AlarmState,
  BoardState,
  ModelCard,
  ProfileLink,
  ThemeColor,
  WarmerAccountCard,
  WarmerColumn,
} from '../types/board';

let uidCounter = 0;
export function createId(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createIdleAlarm(idPrefix = 'alarm'): AlarmState {
  return {
    id: createId(idPrefix),
    label: '',
    durationSeconds: 0,
    endsAt: null,
    status: 'idle',
  };
}

function createProfileLink(label = 'link do perfil'): ProfileLink {
  return {
    id: createId('prof'),
    label,
    url: '',
    alarm: createIdleAlarm('palarm'),
  };
}

export function createNewModelCard(name: string, theme: ThemeColor): ModelCard {
  const shortTarget = name.replace(/^Metas\s+/i, '').trim().toLowerCase() || 'modelo';
  return {
    id: createId('model'),
    name,
    theme,
    headerAlarm: createIdleAlarm('malarm'),
    dailyGoals: [
      { id: createId('g'), text: `enviar referencias para ${shortTarget}`, completed: false },
      { id: createId('g'), text: `enviar referencias para ${shortTarget}`, completed: false },
    ],
    weeklyGoals: [
      { id: createId('g'), text: 'Atingir 100K de views', completed: false },
      { id: createId('g'), text: 'Viralizar um video', completed: false },
    ],
    biweeklyGoals: [
      { id: createId('g'), text: 'Atingir 100K de views', completed: false },
      { id: createId('g'), text: 'Viralizar um video', completed: false },
    ],
    monthlyGoals: [
      { id: createId('g'), text: 'Atingir 100K de views', completed: false },
      { id: createId('g'), text: 'Viralizar um video', completed: false },
    ],
    profiles: Array.from({ length: 6 }, () => createProfileLink('link do perfil')),
    notes: '',
  };
}

export function createNewWarmerAccount(title: string, targetName = 'giseli'): WarmerAccountCard {
  return {
    id: createId('acc'),
    title,
    profileLink: createProfileLink('link do perfil'),
    dailyGoals: [
      { id: createId('g'), text: `enviar referencias para ${targetName}`, completed: false },
      { id: createId('g'), text: `enviar referencias para ${targetName}`, completed: false },
    ],
    warmupExpanded: true,
    warmupDays: [
      {
        id: createId('day'),
        label: 'Dia 1',
        isExpanded: true,
        tasks: [
          { id: createId('t'), text: 'Criar conta', completed: false },
          { id: createId('t'), text: 'colocar foto de perfil', completed: false },
        ],
      },
      {
        id: createId('day'),
        label: 'Dia 2',
        isExpanded: false,
        tasks: [
          { id: createId('t'), text: 'Curtir 10 vídeos do nicho', completed: false },
          { id: createId('t'), text: 'Seguir 5 perfis referência', completed: false },
        ],
      },
      {
        id: createId('day'),
        label: 'Dia 3',
        isExpanded: false,
        tasks: [
          { id: createId('t'), text: 'Comentar em 3 publicações', completed: false },
          { id: createId('t'), text: 'Assistir feed por 15 min', completed: false },
        ],
      },
      {
        id: createId('day'),
        label: 'Dia 4',
        isExpanded: false,
        tasks: [
          { id: createId('t'), text: 'Postar 1º vídeo de aquecimento', completed: false },
          { id: createId('t'), text: 'Responder comentários', completed: false },
        ],
      },
    ],
    dailyNotes: '',
  };
}

export function createNewWarmerColumn(title: string, theme: ThemeColor): WarmerColumn {
  const target = title.replace(/^Aquecedoras\s+(da|do|de)\s+/i, '').trim() || 'Modelo';
  return {
    id: createId('col'),
    title,
    theme,
    accounts: [
      createNewWarmerAccount(`Manuele → ${target} conta 1`, target.toLowerCase()),
      createNewWarmerAccount(`Manuele → ${target} conta 2`, target.toLowerCase()),
    ],
  };
}

export const INITIAL_BOARD_STATE: BoardState = {
  models: [
    {
      id: 'model-giseli',
      name: 'Metas Giseli',
      theme: 'navy',
      headerAlarm: {
        id: 'alarm-model-giseli',
        label: 'Metas Giseli',
        durationSeconds: 0,
        endsAt: null,
        status: 'idle',
      },
      dailyGoals: [
        { id: 'giseli-d1', text: 'enviar referencias para giseli', completed: false },
        { id: 'giseli-d2', text: 'enviar referencias para giseli', completed: false },
        { id: 'giseli-d3', text: 'enviar referencias para giseli', completed: true },
      ],
      weeklyGoals: [
        { id: 'giseli-w1', text: 'Atingir 100K de views', completed: false },
        { id: 'giseli-w2', text: 'Viralizar um video', completed: false },
      ],
      biweeklyGoals: [
        { id: 'giseli-q1', text: 'Atingir 100K de views', completed: false },
        { id: 'giseli-q2', text: 'Viralizar um video', completed: false },
      ],
      monthlyGoals: [
        { id: 'giseli-m1', text: 'Atingir 100K de views', completed: false },
        { id: 'giseli-m2', text: 'Viralizar um video', completed: false },
      ],
      profiles: Array.from({ length: 6 }, (_, i) => ({
        id: `giseli-prof-${i + 1}`,
        label: 'link do perfil',
        url: '',
        alarm: {
          id: `alarm-giseli-prof-${i + 1}`,
          label: `Perfil ${i + 1} - Giseli`,
          durationSeconds: 0,
          endsAt: null,
          status: 'idle',
        },
      })),
      notes: '',
    },
    {
      id: 'model-myara',
      name: 'Metas Myara',
      theme: 'forest',
      headerAlarm: {
        id: 'alarm-model-myara',
        label: 'Metas Myara',
        durationSeconds: 0,
        endsAt: null,
        status: 'idle',
      },
      dailyGoals: [
        { id: 'myara-d1', text: 'enviar referencias para myara', completed: false },
        { id: 'myara-d2', text: 'enviar referencias para myara', completed: false },
        { id: 'myara-d3', text: 'enviar referencias para myara', completed: true },
      ],
      weeklyGoals: [
        { id: 'myara-w1', text: 'Atingir 100K de views', completed: false },
        { id: 'myara-w2', text: 'Viralizar um video', completed: false },
      ],
      biweeklyGoals: [
        { id: 'myara-q1', text: 'Atingir 100K de views', completed: false },
        { id: 'myara-q2', text: 'Viralizar um video', completed: false },
      ],
      monthlyGoals: [
        { id: 'myara-m1', text: 'Atingir 100K de views', completed: false },
        { id: 'myara-m2', text: 'Viralizar um video', completed: false },
      ],
      profiles: Array.from({ length: 6 }, (_, i) => ({
        id: `myara-prof-${i + 1}`,
        label: 'link do perfil',
        url: '',
        alarm: {
          id: `alarm-myara-prof-${i + 1}`,
          label: `Perfil ${i + 1} - Myara`,
          durationSeconds: 0,
          endsAt: null,
          status: 'idle',
        },
      })),
      notes: '',
    },
  ],
  warmerColumns: [
    {
      id: 'col-giseli',
      title: 'Aquecedoras da Giseli',
      theme: 'navy',
      accounts: [
        {
          ...createNewWarmerAccount('Manuele → Giseli conta 1', 'giseli'),
          id: 'giseli-acc-1',
        },
        {
          ...createNewWarmerAccount('Manuele → Giseli conta 2', 'giseli'),
          id: 'giseli-acc-2',
        },
      ],
    },
    {
      id: 'col-myara',
      title: 'Aquecedoras da Myara',
      theme: 'forest',
      accounts: [
        {
          ...createNewWarmerAccount('Manuele → Myara conta 1', 'myara'),
          id: 'myara-acc-1',
        },
        {
          ...createNewWarmerAccount('Manuele → Myara conta 2', 'myara'),
          id: 'myara-acc-2',
        },
      ],
    },
  ],
};
