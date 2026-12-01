import React, { useState } from 'react';
import { ChevronRight, Plus, Trash2, Pencil, Check } from 'lucide-react';
import { AlarmState, ThemeColor, WarmerAccountCard } from '../types/board';
import { THEME_PALETTES } from '../utils/theme';
import { GoalCheckboxRow } from './GoalCheckboxRow';
import { ProfileBar } from './ProfileBar';

interface WarmerAccountCardViewProps {
  account: WarmerAccountCard;
  theme: ThemeColor;
  nowMs: number;
  canDelete: boolean;
  columnWidth: number;
  onResizeDimensions: (nextWidth?: number, nextMinHeight?: number) => void;
  onUpdateTitle: (title: string) => void;
  onDeleteAccount: () => void;
  onUpdateProfile: (label: string, url: string) => void;
  onToggleDailyGoal: (goalId: string) => void;
  onUpdateDailyGoalText: (goalId: string, text: string) => void;
  onDeleteDailyGoal: (goalId: string) => void;
  onAddDailyGoal: (text: string) => void;
  onToggleWarmupExpanded: () => void;
  onToggleDayExpanded: (dayId: string) => void;
  onToggleDayTask: (dayId: string, taskId: string) => void;
  onUpdateDayTaskText: (dayId: string, taskId: string, text: string) => void;
  onDeleteDayTask: (dayId: string, taskId: string) => void;
  onAddDayTask: (dayId: string, text: string) => void;
  onUpdateDailyNotes: (notes: string) => void;
  onOpenAlarmModal: (alarm: AlarmState, contextTitle: string, allowSchedule?: boolean) => void;
}

export const WarmerAccountCardView: React.FC<WarmerAccountCardViewProps> = ({
  account,
  theme,
  nowMs,
  canDelete,
  columnWidth,
  onResizeDimensions,
  onUpdateTitle,
  onDeleteAccount,
  onUpdateProfile,
  onToggleDailyGoal,
  onUpdateDailyGoalText,
  onDeleteDailyGoal,
  onAddDailyGoal,
  onToggleWarmupExpanded,
  onToggleDayExpanded,
  onToggleDayTask,
  onUpdateDayTaskText,
  onDeleteDayTask,
  onAddDayTask,
  onUpdateDailyNotes,
  onOpenAlarmModal,
}) => {
  const palette = THEME_PALETTES[theme];
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(account.title);
  const [addingDaily, setAddingDaily] = useState(false);
  const [newDailyText, setNewDailyText] = useState('');
  const [addingDayId, setAddingDayId] = useState<string | null>(null);
  const [newDayTaskText, setNewDayTaskText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed) onUpdateTitle(trimmed);
    else setTitleDraft(account.title);
    setEditingTitle(false);
  };

  const commitNewDaily = () => {
    const trimmed = newDailyText.trim();
    if (trimmed) onAddDailyGoal(trimmed);
    setNewDailyText('');
    setAddingDaily(false);
  };

  const commitNewDayTask = (dayId: string) => {
    const trimmed = newDayTaskText.trim();
    if (trimmed) onAddDayTask(dayId, trimmed);
    setNewDayTaskText('');
    setAddingDayId(null);
  };

  const cardRef = React.useRef<HTMLDivElement>(null);

  const startCornerResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = columnWidth;
    const startHeight = cardRef.current?.getBoundingClientRect().height ?? (account.minHeight || 340);

    const onPointerMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const nextWidth = Math.max(290, Math.min(1000, Math.round(startWidth + dx)));
      const nextHeight = Math.max(280, Math.min(1400, Math.round(startHeight + dy)));
      onResizeDimensions(nextWidth, nextHeight);
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  return (
    <div
      ref={cardRef}
      style={account.minHeight ? { minHeight: `${account.minHeight}px` } : undefined}
      className={`relative flex flex-col rounded-[6px] border px-4 py-3.5 text-white shadow-sm ${palette.cardBg} ${palette.cardBorder}`}
    >
      {/* Account Card Title */}
      <div className="group mb-2.5 flex items-center justify-between gap-2">
        {editingTitle ? (
          <div className="flex flex-1 items-center gap-1">
            <input
              autoFocus
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTitle();
                if (e.key === 'Escape') {
                  setTitleDraft(account.title);
                  setEditingTitle(false);
                }
              }}
              className="w-full rounded bg-white/10 px-2 py-0.5 text-[18px] font-bold text-white outline-none ring-1 ring-[#4CC2FF]"
            />
            <button
              type="button"
              onClick={commitTitle}
              className="rounded bg-white/15 p-1 text-white hover:bg-white/25"
              aria-label="Salvar título"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <h3
              onDoubleClick={() => setEditingTitle(true)}
              title="Duplo clique para renomear"
              className="truncate text-[19px] font-bold tracking-tight text-white"
            >
              {account.title}
            </h3>
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="rounded p-1 text-white/40 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/10 hover:text-white"
              title="Renomear conta"
              aria-label="Renomear conta"
            >
              <Pencil className="h-3 w-3" />
            </button>
          </div>
        )}

        {canDelete && !editingTitle && (
          confirmDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onDeleteAccount}
                className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-red-500"
              >
                Excluir
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] text-white hover:bg-white/25"
              >
                Não
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded p-1 text-white/40 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-300"
              title="Excluir conta"
              aria-label="Excluir conta"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )
        )}
      </div>

      {/* Link do perfil + Adicionar Alarme */}
      <div className="mb-3 w-full max-w-[270px]">
        <ProfileBar
          profile={account.profileLink}
          nowMs={nowMs}
          contextTitle={account.title}
          onUpdateProfile={onUpdateProfile}
          onOpenAlarmModal={onOpenAlarmModal}
        />
      </div>

      {/* Metas diárias */}
      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between">
          <h4 className="text-[13px] font-bold text-white">metas diarias</h4>
          <button
            type="button"
            onClick={() => {
              setAddingDaily(true);
              setNewDailyText('');
            }}
            title="Adicionar meta diária"
            className="rounded p-0.5 text-white/45 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Adicionar meta diária"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-0.5">
          {account.dailyGoals.map((goal) => (
            <GoalCheckboxRow
              key={goal.id}
              goal={goal}
              onToggle={() => onToggleDailyGoal(goal.id)}
              onUpdateText={(text) => onUpdateDailyGoalText(goal.id, text)}
              onDelete={() => onDeleteDailyGoal(goal.id)}
            />
          ))}
          {addingDaily && (
            <div className="pt-1">
              <input
                autoFocus
                type="text"
                value={newDailyText}
                onChange={(e) => setNewDailyText(e.target.value)}
                onBlur={commitNewDaily}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitNewDaily();
                  if (e.key === 'Escape') {
                    setNewDailyText('');
                    setAddingDaily(false);
                  }
                }}
                placeholder="Nova meta diária..."
                className="w-full rounded bg-white/10 px-2 py-1 text-xs text-white placeholder-white/45 outline-none ring-1 ring-[#4CC2FF]"
              />
            </div>
          )}
        </div>
      </div>

      <hr className={`my-3 border-t ${palette.divider}`} />

      {/* Esteira de Aquecimento (Collapsible via Blue Arrow) */}
      <div className="mb-3">
        <button
          type="button"
          onClick={onToggleWarmupExpanded}
          aria-expanded={account.warmupExpanded}
          className="group flex w-full items-center gap-1 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4CC2FF] rounded-sm"
        >
          <ChevronRight
            className={`h-4 w-4 shrink-0 text-[#3B82F6] transition-transform duration-150 ${
              account.warmupExpanded ? 'rotate-90' : 'rotate-0'
            }`}
          />
          <span className="text-[13.5px] font-bold text-white group-hover:text-blue-200">
            Esteira de Aquecimento
          </span>
        </button>

        {account.warmupExpanded && (
          <div className="mt-1.5 pl-3">
            {account.warmupDays.map((day) => (
              <div
                key={day.id}
                className="border-b border-white/15 py-1.5 last:border-b-0"
              >
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleDayExpanded(day.id)}
                    aria-expanded={day.isExpanded}
                    className="group flex flex-1 items-center gap-1 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4CC2FF] rounded-sm"
                  >
                    <ChevronRight
                      className={`h-3.5 w-3.5 shrink-0 text-[#3B82F6] transition-transform duration-150 ${
                        day.isExpanded ? 'rotate-90' : 'rotate-0'
                      }`}
                    />
                    <span className="text-[12.5px] font-bold text-white group-hover:text-blue-200">
                      {day.label}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!day.isExpanded) onToggleDayExpanded(day.id);
                      setAddingDayId(day.id);
                      setNewDayTaskText('');
                    }}
                    title={`Adicionar tarefa em ${day.label}`}
                    className="rounded p-0.5 text-white/40 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label={`Adicionar tarefa ${day.label}`}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                {day.isExpanded && (
                  <div className="mt-1 space-y-0.5 pl-4">
                    {day.tasks.map((task) => (
                      <GoalCheckboxRow
                        key={task.id}
                        goal={task}
                        onToggle={() => onToggleDayTask(day.id, task.id)}
                        onUpdateText={(text) => onUpdateDayTaskText(day.id, task.id, text)}
                        onDelete={() => onDeleteDayTask(day.id, task.id)}
                      />
                    ))}
                    {addingDayId === day.id && (
                      <div className="pt-1">
                        <input
                          autoFocus
                          type="text"
                          value={newDayTaskText}
                          onChange={(e) => setNewDayTaskText(e.target.value)}
                          onBlur={() => commitNewDayTask(day.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitNewDayTask(day.id);
                            if (e.key === 'Escape') {
                              setNewDayTaskText('');
                              setAddingDayId(null);
                            }
                          }}
                          placeholder="Nova etapa..."
                          className="w-full rounded bg-white/10 px-2 py-0.5 text-xs text-white placeholder-white/45 outline-none ring-1 ring-[#4CC2FF]"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Observações diárias */}
      <div className="flex flex-1 flex-col">
        <h4 className="mb-1 text-[13px] font-bold text-white">Observações diarias</h4>
        <textarea
          rows={2}
          value={account.dailyNotes}
          onChange={(e) => onUpdateDailyNotes(e.target.value)}
          placeholder="Digite seu texto aqui"
          className="min-h-[52px] w-full max-w-full flex-1 resize rounded bg-transparent px-1 py-1 text-[12px] text-white/90 placeholder-white/60 outline-none transition-colors focus:bg-white/5 focus:ring-1 focus:ring-white/25"
        />
      </div>

      {/* Corner Resize Grip (Vertical + Horizontal) */}
      <div
        onPointerDown={startCornerResize}
        onDoubleClick={() => onResizeDimensions(365, undefined)}
        title="Arraste para redimensionar horizontal e verticalmente (duplo clique para padrão)"
        className="absolute right-1 bottom-1 flex h-4 w-4 cursor-nwse-resize items-end justify-end p-0.5 text-white/35 transition-colors hover:text-white/85"
        aria-label="Redimensionar cartão"
      >
        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M11 5L5 11M11 9L9 11" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
};
