import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Volume2, VolumeX, RotateCcw, Pencil, Trash2, Check, BellRing } from 'lucide-react';
import {
  ActiveTimerModalTarget,
  AlarmState,
  BoardState,
  ModelCard,
  WarmerColumn,
} from './types/board';
import {
  INITIAL_BOARD_STATE,
  createId,
  createIdleAlarm,
  createNewModelCard,
  createNewWarmerAccount,
  createNewWarmerColumn,
} from './data/initialBoard';
import { THEME_ORDER, THEME_PALETTES } from './utils/theme';
import { playAlarmBurst, unlockAudio } from './utils/sound';
import { ModelCardView } from './components/ModelCardView';
import { WarmerAccountCardView } from './components/WarmerAccountCardView';
import { TimerModal } from './components/TimerModal';

const STORAGE_KEY = 'painel-metas-aquecedoras-v1';

function loadInitialBoard(): BoardState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_BOARD_STATE;
    const parsed = JSON.parse(raw) as BoardState;
    if (
      parsed &&
      Array.isArray(parsed.models) &&
      Array.isArray(parsed.warmerColumns)
    ) {
      return parsed;
    }
  } catch {
    // Fallback to initial seed
  }
  return INITIAL_BOARD_STATE;
}

function mapAllAlarms(
  state: BoardState,
  fn: (alarm: AlarmState) => AlarmState
): BoardState {
  return {
    models: state.models.map((m) => ({
      ...m,
      headerAlarm: fn(m.headerAlarm),
      profiles: m.profiles.map((p) => ({
        ...p,
        alarm: fn(p.alarm),
      })),
    })),
    warmerColumns: state.warmerColumns.map((col) => ({
      ...col,
      accounts: col.accounts.map((acc) => ({
        ...acc,
        profileLink: {
          ...acc.profileLink,
          alarm: fn(acc.profileLink.alarm),
        },
      })),
    })),
  };
}

function hasAnyRingingAlarm(state: BoardState): boolean {
  for (const m of state.models) {
    if (m.headerAlarm.status === 'ringing') return true;
    for (const p of m.profiles) {
      if (p.alarm.status === 'ringing') return true;
    }
  }
  for (const col of state.warmerColumns) {
    for (const acc of col.accounts) {
      if (acc.profileLink.alarm.status === 'ringing') return true;
    }
  }
  return false;
}

export default function App() {
  const [board, setBoard] = useState<BoardState>(loadInitialBoard);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [modalTarget, setModalTarget] = useState<ActiveTimerModalTarget | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  // Inline creation states for "Adicionar Novo" buttons
  const [addingModel, setAddingModel] = useState(false);
  const [newModelName, setNewModelName] = useState('');
  const [addingColumn, setAddingColumn] = useState(false);
  const [newColumnName, setNewColumnName] = useState('');
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [colTitleDraft, setColTitleDraft] = useState('');
  const [confirmDeleteColId, setConfirmDeleteColId] = useState<string | null>(null);

  // Persist board to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
    } catch {
      // Ignore storage quota errors
    }
  }, [board]);

  // Unlock Web Audio on first user interaction anywhere in the app
  useEffect(() => {
    const handleUnlock = () => unlockAudio();
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  // Global timer tick & completion detector (countdowns + daily scheduled times)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      const d = new Date(current);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      const slotKey = `${dateKey} ${hhmm}`;

      setBoard((prev) => {
        let changed = false;
        const next = mapAllAlarms(prev, (alarm) => {
          if (
            alarm.mode === 'schedule' &&
            alarm.status === 'running' &&
            alarm.dailyTimes &&
            alarm.dailyTimes.includes(hhmm) &&
            alarm.lastTriggeredSlot !== slotKey
          ) {
            changed = true;
            return {
              ...alarm,
              status: 'ringing',
              lastTriggeredSlot: slotKey,
              ringingTimeLabel: hhmm,
            };
          }

          if (
            alarm.mode !== 'schedule' &&
            alarm.status === 'running' &&
            alarm.endsAt !== null &&
            alarm.endsAt <= current
          ) {
            changed = true;
            return {
              ...alarm,
              status: 'ringing',
              endsAt: null,
            };
          }
          return alarm;
        });
        return changed ? next : prev;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, []);

  // Play continuous alarm-clock sound while any alarm is ringing
  const hasRingingAlarm = useMemo(() => hasAnyRingingAlarm(board), [board]);

  useEffect(() => {
    if (!hasRingingAlarm || !soundEnabled) return;

    playAlarmBurst();
    const loopId = window.setInterval(() => {
      playAlarmBurst();
    }, 1150);

    return () => window.clearInterval(loopId);
  }, [hasRingingAlarm, soundEnabled]);

  const handleOpenAlarmModal = useCallback(
    (alarm: AlarmState, contextTitle: string, allowSchedule = false) => {
      unlockAudio();
      setModalTarget({
        alarmId: alarm.id,
        contextTitle,
        currentAlarm: alarm,
        allowSchedule,
      });
    },
    []
  );

  const handleSaveTimer = useCallback(
    (alarmId: string, totalSeconds: number, label: string) => {
      unlockAudio();
      const endsAt = Date.now() + totalSeconds * 1000;
      setBoard((prev) =>
        mapAllAlarms(prev, (alarm) =>
          alarm.id === alarmId
            ? {
                ...alarm,
                mode: 'timer',
                label,
                durationSeconds: totalSeconds,
                endsAt,
                dailyTimes: [],
                lastTriggeredSlot: null,
                ringingTimeLabel: undefined,
                status: 'running',
              }
            : alarm
        )
      );
      setModalTarget(null);
    },
    []
  );

  const handleSaveSchedule = useCallback(
    (alarmId: string, dailyTimes: string[], label: string) => {
      unlockAudio();
      const sorted = [...dailyTimes].sort();
      setBoard((prev) =>
        mapAllAlarms(prev, (alarm) =>
          alarm.id === alarmId
            ? {
                ...alarm,
                mode: 'schedule',
                label,
                durationSeconds: 0,
                endsAt: null,
                dailyTimes: sorted,
                lastTriggeredSlot: null,
                ringingTimeLabel: undefined,
                status: 'running',
              }
            : alarm
        )
      );
      setModalTarget(null);
    },
    []
  );

  const handleSilenceSchedule = useCallback((alarmId: string) => {
    setBoard((prev) =>
      mapAllAlarms(prev, (alarm) =>
        alarm.id === alarmId
          ? {
              ...alarm,
              status: 'running',
              ringingTimeLabel: undefined,
            }
          : alarm
      )
    );
  }, []);

  const handleResetAlarm = useCallback((alarmId: string) => {
    setBoard((prev) =>
      mapAllAlarms(prev, (alarm) =>
        alarm.id === alarmId
          ? {
              ...alarm,
              mode: 'timer',
              durationSeconds: 0,
              endsAt: null,
              dailyTimes: [],
              lastTriggeredSlot: null,
              ringingTimeLabel: undefined,
              status: 'idle',
            }
          : alarm
      )
    );
  }, []);

  // Model card handlers
  const updateModel = (
    modelId: string,
    updater: (model: ModelCard) => ModelCard
  ) => {
    setBoard((prev) => ({
      ...prev,
      models: prev.models.map((m) => (m.id === modelId ? updater(m) : m)),
    }));
  };

  const handleAddModel = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newModelName.trim() || `Metas Modelo ${board.models.length + 1}`;
    const nextTheme = THEME_ORDER[board.models.length % THEME_ORDER.length];
    const card = createNewModelCard(
      /^Metas\s+/i.test(clean) ? clean : `Metas ${clean}`,
      nextTheme
    );
    setBoard((prev) => ({
      ...prev,
      models: [...prev.models, card],
    }));
    setNewModelName('');
    setAddingModel(false);
  };

  // Warmer column handlers
  const updateWarmerColumn = (
    colId: string,
    updater: (col: WarmerColumn) => WarmerColumn
  ) => {
    setBoard((prev) => ({
      ...prev,
      warmerColumns: prev.warmerColumns.map((col) =>
        col.id === colId ? updater(col) : col
      ),
    }));
  };

  const handleAddAccountToColumn = (colId: string) => {
    updateWarmerColumn(colId, (col) => {
      const targetMatch = col.title.replace(/^Aquecedoras\s+(da|do|de)\s+/i, '').trim() || 'Modelo';
      const nextNum = col.accounts.length + 1;
      const nextAccount = createNewWarmerAccount(
        `Manuele → ${targetMatch} conta ${nextNum}`,
        targetMatch.toLowerCase()
      );
      return {
        ...col,
        accounts: [...col.accounts, nextAccount],
      };
    });
  };

  const handleAddWarmerColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const clean =
      newColumnName.trim() || `Aquecedoras ${board.warmerColumns.length + 1}`;
    const nextTheme =
      THEME_ORDER[board.warmerColumns.length % THEME_ORDER.length];
    const formattedTitle = /^Aquecedoras/i.test(clean)
      ? clean
      : `Aquecedoras da ${clean}`;
    const newCol = createNewWarmerColumn(formattedTitle, nextTheme);
    setBoard((prev) => ({
      ...prev,
      warmerColumns: [...prev.warmerColumns, newCol],
    }));
    setNewColumnName('');
    setAddingColumn(false);
  };

  const commitColTitle = (colId: string) => {
    const trimmed = colTitleDraft.trim();
    if (trimmed) {
      updateWarmerColumn(colId, (col) => ({ ...col, title: trimmed }));
    }
    setEditingColId(null);
  };

  const modelsColWidth = board.modelsColumnWidth ?? 515;

  const startColumnWidthResize = (
    e: React.PointerEvent<HTMLDivElement>,
    initialWidth: number,
    minW: number,
    onWidthChange: (nextW: number) => void
  ) => {
    e.preventDefault();
    const startX = e.clientX;

    const onPointerMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const nextW = Math.max(minW, Math.min(1100, Math.round(initialWidth + dx)));
      onWidthChange(nextW);
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  return (
    <div className="min-h-screen bg-[#B7B9BC] text-slate-900 flex flex-col">
      {/* Minimal subtle utility strip at top-right */}
      <div className="flex items-center justify-end gap-2 px-5 pt-2.5 pb-1">
        <button
          type="button"
          onClick={() => {
            unlockAudio();
            playAlarmBurst();
          }}
          className="inline-flex items-center gap-1.5 rounded-md bg-black/15 px-2.5 py-1 text-xs font-semibold text-slate-900 transition-colors hover:bg-black/25 whitespace-nowrap shrink-0"
          title="Ouvir toque do alarme para testar o volume"
        >
          <BellRing className="h-3.5 w-3.5" />
          <span>Testar som</span>
        </button>

        <button
          type="button"
          onClick={() => {
            unlockAudio();
            setSoundEnabled((prev) => !prev);
          }}
          className="inline-flex items-center gap-1.5 rounded-md bg-black/15 px-2.5 py-1 text-xs font-semibold text-slate-900 transition-colors hover:bg-black/25 whitespace-nowrap shrink-0"
          title={soundEnabled ? 'Silenciar som dos alarmes' : 'Ativar som dos alarmes'}
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" />
          )}
          <span>{soundEnabled ? 'Som ligado' : 'Som desligado'}</span>
        </button>

        {confirmReset ? (
          <div className="inline-flex items-center gap-1.5 rounded-md bg-red-600/90 px-2.5 py-1 text-xs font-semibold text-white">
            <span>Restaurar padrão?</span>
            <button
              type="button"
              onClick={() => {
                setBoard(INITIAL_BOARD_STATE);
                localStorage.removeItem(STORAGE_KEY);
                setConfirmReset(false);
              }}
              className="rounded bg-white px-1.5 py-0.5 text-[11px] font-bold text-red-700 hover:bg-red-50"
            >
              Sim
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded bg-black/25 px-1.5 py-0.5 text-[11px] text-white hover:bg-black/40"
            >
              Não
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-black/15 px-2.5 py-1 text-xs font-semibold text-slate-900 transition-colors hover:bg-black/25 whitespace-nowrap shrink-0"
            title="Restaurar dados iniciais do painel"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Resetar painel</span>
          </button>
        )}
      </div>

      {/* Main Horizontal Board */}
      <main className="board-scroll flex flex-1 items-start gap-4 overflow-x-auto px-4 pt-1 pb-8">
        {/* Column 1: Modelos e Metas */}
        <section
          style={{ width: `${modelsColWidth}px` }}
          className="flex shrink-0 flex-col"
        >
          <h1 className="mb-3 text-center text-[26px] font-extrabold tracking-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]">
            Modelos e Metas
          </h1>

          <div className="space-y-4">
            {board.models.map((model) => (
              <ModelCardView
                key={model.id}
                model={model}
                nowMs={nowMs}
                canDelete={board.models.length > 1}
                columnWidth={modelsColWidth}
                onResizeDimensions={(nextWidth, nextMinHeight) =>
                  setBoard((prev) => ({
                    ...prev,
                    modelsColumnWidth: nextWidth ?? prev.modelsColumnWidth,
                    models: prev.models.map((m) =>
                      m.id === model.id ? { ...m, minHeight: nextMinHeight } : m
                    ),
                  }))
                }
                onUpdateName={(name) =>
                  updateModel(model.id, (m) => ({ ...m, name }))
                }
                onDeleteModel={() =>
                  setBoard((prev) => ({
                    ...prev,
                    models: prev.models.filter((m) => m.id !== model.id),
                  }))
                }
                onToggleGoal={(bucket, goalId) =>
                  updateModel(model.id, (m) => ({
                    ...m,
                    [bucket]: m[bucket].map((g) =>
                      g.id === goalId ? { ...g, completed: !g.completed } : g
                    ),
                  }))
                }
                onUpdateGoalText={(bucket, goalId, text) =>
                  updateModel(model.id, (m) => ({
                    ...m,
                    [bucket]: m[bucket].map((g) =>
                      g.id === goalId ? { ...g, text } : g
                    ),
                  }))
                }
                onDeleteGoal={(bucket, goalId) =>
                  updateModel(model.id, (m) => ({
                    ...m,
                    [bucket]: m[bucket].filter((g) => g.id !== goalId),
                  }))
                }
                onAddGoal={(bucket, text) =>
                  updateModel(model.id, (m) => ({
                    ...m,
                    [bucket]: [
                      ...m[bucket],
                      { id: createId('g'), text, completed: false },
                    ],
                  }))
                }
                onUpdateProfile={(profileId, label, url) =>
                  updateModel(model.id, (m) => ({
                    ...m,
                    profiles: m.profiles.map((p) =>
                      p.id === profileId ? { ...p, label, url } : p
                    ),
                  }))
                }
                onAddProfile={() =>
                  updateModel(model.id, (m) => ({
                    ...m,
                    profiles: [
                      ...m.profiles,
                      {
                        id: createId('prof'),
                        label: 'link do perfil',
                        url: '',
                        alarm: createIdleAlarm('palarm'),
                      },
                    ],
                  }))
                }
                onUpdateNotes={(notes) =>
                  updateModel(model.id, (m) => ({ ...m, notes }))
                }
                onOpenAlarmModal={handleOpenAlarmModal}
              />
            ))}
          </div>

          {/* Adicionar Novo Modelo */}
          <div className="mt-3">
            {addingModel ? (
              <form
                onSubmit={handleAddModel}
                className="flex items-center gap-2 rounded-md bg-white/80 p-2 shadow-sm"
              >
                <input
                  autoFocus
                  type="text"
                  value={newModelName}
                  onChange={(e) => setNewModelName(e.target.value)}
                  placeholder="Nome da modelo (ex: Metas Ana)"
                  className="min-w-0 flex-1 rounded bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder-slate-400 outline-none ring-1 ring-slate-300 focus:ring-[#1976D2]"
                />
                <button
                  type="submit"
                  className="rounded bg-[#1976D2] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1565C0]"
                >
                  Criar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingModel(false);
                    setNewModelName('');
                  }}
                  className="rounded bg-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-400"
                >
                  Cancelar
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingModel(true)}
                className="w-full rounded-[4px] bg-[#E5E6E8] py-2.5 text-center text-[17px] font-medium text-white/95 shadow-sm transition-colors hover:bg-[#ECEEEF] hover:text-slate-700 text-shadow-none"
                style={{ color: '#FFFFFF', textShadow: '0 1px 2px rgba(0,0,0,0.18)' }}
              >
                Adicionar Novo
              </button>
            )}
          </div>
        </section>

        {/* Vertical Thick Divider (Resizable horizontally) after Modelos e Metas */}
        <div
          onPointerDown={(e) =>
            startColumnWidthResize(e, modelsColWidth, 360, (nextW) =>
              setBoard((prev) => ({ ...prev, modelsColumnWidth: nextW }))
            )
          }
          onDoubleClick={() =>
            setBoard((prev) => ({ ...prev, modelsColumnWidth: 515 }))
          }
          title="Arraste para ajustar a largura da coluna (duplo clique para padrão)"
          className="group mt-2 flex w-3 shrink-0 cursor-ew-resize justify-center self-stretch"
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionar largura de Modelos e Metas"
        >
          <div className="w-[6px] rounded-full bg-[#3A3C40] transition-colors group-hover:bg-[#1976D2]" />
        </div>

        {/* Aquecedoras Columns */}
        {board.warmerColumns.map((col) => {
          const palette = THEME_PALETTES[col.theme];
          const colWidth = col.width ?? 365;
          return (
            <React.Fragment key={col.id}>
              <section
                style={{ width: `${colWidth}px` }}
                className={`flex shrink-0 flex-col rounded-[10px] p-3 shadow-sm ${palette.columnBg}`}
              >
                {/* Column Header */}
                <div className="group mb-3 flex items-center justify-center gap-1.5 px-1">
                  {editingColId === col.id ? (
                    <div className="flex w-full items-center gap-1">
                      <input
                        autoFocus
                        type="text"
                        value={colTitleDraft}
                        onChange={(e) => setColTitleDraft(e.target.value)}
                        onBlur={() => commitColTitle(col.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitColTitle(col.id);
                          if (e.key === 'Escape') setEditingColId(null);
                        }}
                        className="w-full rounded bg-white/15 px-2 py-0.5 text-center text-[20px] font-extrabold text-white outline-none ring-1 ring-[#4CC2FF]"
                      />
                      <button
                        type="button"
                        onClick={() => commitColTitle(col.id)}
                        className="rounded bg-white/20 p-1 text-white"
                        aria-label="Salvar nome da coluna"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <h2
                        onDoubleClick={() => {
                          setEditingColId(col.id);
                          setColTitleDraft(col.title);
                        }}
                        title="Duplo clique para renomear coluna"
                        className="truncate text-center text-[23px] font-extrabold tracking-tight text-white"
                      >
                        {col.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingColId(col.id);
                          setColTitleDraft(col.title);
                        }}
                        className="rounded p-1 text-white/40 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/15 hover:text-white"
                        title="Renomear coluna"
                        aria-label="Renomear coluna"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {board.warmerColumns.length > 1 && (
                        confirmDeleteColId === col.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setBoard((prev) => ({
                                  ...prev,
                                  warmerColumns: prev.warmerColumns.filter(
                                    (c) => c.id !== col.id
                                  ),
                                }));
                                setConfirmDeleteColId(null);
                              }}
                              className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white"
                            >
                              Excluir
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteColId(null)}
                              className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] text-white"
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteColId(col.id)}
                            className="rounded p-1 text-white/40 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-200"
                            title="Excluir coluna"
                            aria-label="Excluir coluna"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )
                      )}
                    </>
                  )}
                </div>

                {/* Account Cards */}
                <div className="space-y-3.5">
                  {col.accounts.map((account) => (
                    <WarmerAccountCardView
                      key={account.id}
                      account={account}
                      theme={col.theme}
                      nowMs={nowMs}
                      canDelete={col.accounts.length > 1}
                      columnWidth={colWidth}
                      onResizeDimensions={(nextWidth, nextMinHeight) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          width: nextWidth ?? c.width,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? { ...a, minHeight: nextMinHeight }
                              : a
                          ),
                        }))
                      }
                      onUpdateTitle={(title) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id ? { ...a, title } : a
                          ),
                        }))
                      }
                      onDeleteAccount={() =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.filter((a) => a.id !== account.id),
                        }))
                      }
                      onUpdateProfile={(label, url) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  profileLink: { ...a.profileLink, label, url },
                                }
                              : a
                          ),
                        }))
                      }
                      onToggleDailyGoal={(goalId) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  dailyGoals: a.dailyGoals.map((g) =>
                                    g.id === goalId
                                      ? { ...g, completed: !g.completed }
                                      : g
                                  ),
                                }
                              : a
                          ),
                        }))
                      }
                      onUpdateDailyGoalText={(goalId, text) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  dailyGoals: a.dailyGoals.map((g) =>
                                    g.id === goalId ? { ...g, text } : g
                                  ),
                                }
                              : a
                          ),
                        }))
                      }
                      onDeleteDailyGoal={(goalId) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  dailyGoals: a.dailyGoals.filter(
                                    (g) => g.id !== goalId
                                  ),
                                }
                              : a
                          ),
                        }))
                      }
                      onAddDailyGoal={(text) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  dailyGoals: [
                                    ...a.dailyGoals,
                                    { id: createId('g'), text, completed: false },
                                  ],
                                }
                              : a
                          ),
                        }))
                      }
                      onToggleWarmupExpanded={() =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? { ...a, warmupExpanded: !a.warmupExpanded }
                              : a
                          ),
                        }))
                      }
                      onToggleDayExpanded={(dayId) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  warmupDays: a.warmupDays.map((d) =>
                                    d.id === dayId
                                      ? { ...d, isExpanded: !d.isExpanded }
                                      : d
                                  ),
                                }
                              : a
                          ),
                        }))
                      }
                      onToggleDayTask={(dayId, taskId) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  warmupDays: a.warmupDays.map((d) =>
                                    d.id === dayId
                                      ? {
                                          ...d,
                                          tasks: d.tasks.map((t) =>
                                            t.id === taskId
                                              ? { ...t, completed: !t.completed }
                                              : t
                                          ),
                                        }
                                      : d
                                  ),
                                }
                              : a
                          ),
                        }))
                      }
                      onUpdateDayTaskText={(dayId, taskId, text) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  warmupDays: a.warmupDays.map((d) =>
                                    d.id === dayId
                                      ? {
                                          ...d,
                                          tasks: d.tasks.map((t) =>
                                            t.id === taskId ? { ...t, text } : t
                                          ),
                                        }
                                      : d
                                  ),
                                }
                              : a
                          ),
                        }))
                      }
                      onDeleteDayTask={(dayId, taskId) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  warmupDays: a.warmupDays.map((d) =>
                                    d.id === dayId
                                      ? {
                                          ...d,
                                          tasks: d.tasks.filter(
                                            (t) => t.id !== taskId
                                          ),
                                        }
                                      : d
                                  ),
                                }
                              : a
                          ),
                        }))
                      }
                      onAddDayTask={(dayId, text) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id
                              ? {
                                  ...a,
                                  warmupDays: a.warmupDays.map((d) =>
                                    d.id === dayId
                                      ? {
                                          ...d,
                                          tasks: [
                                            ...d.tasks,
                                            {
                                              id: createId('t'),
                                              text,
                                              completed: false,
                                            },
                                          ],
                                        }
                                      : d
                                  ),
                                }
                              : a
                          ),
                        }))
                      }
                      onUpdateDailyNotes={(dailyNotes) =>
                        updateWarmerColumn(col.id, (c) => ({
                          ...c,
                          accounts: c.accounts.map((a) =>
                            a.id === account.id ? { ...a, dailyNotes } : a
                          ),
                        }))
                      }
                      onOpenAlarmModal={handleOpenAlarmModal}
                    />
                  ))}
                </div>

                {/* Adicionar Nova Conta na Coluna */}
                <button
                  type="button"
                  onClick={() => handleAddAccountToColumn(col.id)}
                  className={`mt-3.5 w-full rounded-[4px] py-2.5 text-center text-[15px] font-medium text-white/90 transition-colors ${palette.addBtnBg} ${palette.addBtnHover}`}
                >
                  Adicionar Novo
                </button>
              </section>

              {/* Vertical Separator Line (Resizable horizontally) */}
              <div
                onPointerDown={(e) =>
                  startColumnWidthResize(e, colWidth, 290, (nextW) =>
                    updateWarmerColumn(col.id, (c) => ({ ...c, width: nextW }))
                  )
                }
                onDoubleClick={() =>
                  updateWarmerColumn(col.id, (c) => ({ ...c, width: 365 }))
                }
                title="Arraste para ajustar a largura da coluna (duplo clique para padrão)"
                className="group mt-6 flex w-3 shrink-0 cursor-ew-resize justify-center self-stretch"
                role="separator"
                aria-orientation="vertical"
                aria-label={`Redimensionar largura de ${col.title}`}
              >
                <div className="w-[4px] rounded-full bg-[#4A4D52] transition-colors group-hover:bg-[#1976D2]" />
              </div>
            </React.Fragment>
          );
        })}

        {/* Rightmost Adicionar Novo (Add New Warmer Column) */}
        <div className="flex shrink-0 items-center self-center py-8 pr-6 pl-2">
          {addingColumn ? (
            <form
              onSubmit={handleAddWarmerColumn}
              className="flex w-[240px] flex-col gap-2 rounded-lg bg-white/85 p-3 shadow-md"
            >
              <label className="text-xs font-bold text-slate-800">
                Nova coluna de aquecedoras
              </label>
              <input
                autoFocus
                type="text"
                value={newColumnName}
                onChange={(e) => setNewColumnName(e.target.value)}
                placeholder="Ex: Aquecedoras da Ana"
                className="rounded bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder-slate-400 outline-none ring-1 ring-slate-300 focus:ring-[#1976D2]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded bg-[#1976D2] py-1.5 text-xs font-bold text-white hover:bg-[#1565C0]"
                >
                  Criar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingColumn(false);
                    setNewColumnName('');
                  }}
                  className="flex-1 rounded bg-slate-300 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-400"
                >
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingColumn(true)}
              className="flex h-[108px] w-[205px] items-center justify-center rounded-[4px] bg-[#CACCCE]/80 text-[17px] font-medium text-white shadow-sm transition-colors hover:bg-[#D7D9DC]"
              style={{ textShadow: '0 1px 2px rgba(0,0,0,0.16)' }}
            >
              Adicionar Novo
            </button>
          )}
        </div>
      </main>

      {/* Timer / Alarm Modal */}
      <TimerModal
        target={modalTarget}
        onClose={() => setModalTarget(null)}
        onSaveTimer={handleSaveTimer}
        onSaveSchedule={handleSaveSchedule}
        onSilenceSchedule={handleSilenceSchedule}
        onResetAlarm={handleResetAlarm}
      />
    </div>
  );
}
