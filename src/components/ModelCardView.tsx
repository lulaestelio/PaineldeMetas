import React, { useState } from 'react';
import { Plus, Trash2, Pencil, Check } from 'lucide-react';
import { AlarmState, ModelCard } from '../types/board';
import { THEME_PALETTES } from '../utils/theme';
import { AlarmButton } from './AlarmButton';
import { GoalCheckboxRow } from './GoalCheckboxRow';
import { ProfileBar } from './ProfileBar';

type GoalBucket = 'dailyGoals' | 'weeklyGoals' | 'biweeklyGoals' | 'monthlyGoals';

interface ModelCardViewProps {
  model: ModelCard;
  nowMs: number;
  canDelete: boolean;
  columnWidth: number;
  onResizeDimensions: (nextWidth?: number, nextMinHeight?: number) => void;
  onUpdateName: (name: string) => void;
  onDeleteModel: () => void;
  onToggleGoal: (bucket: GoalBucket, goalId: string) => void;
  onUpdateGoalText: (bucket: GoalBucket, goalId: string, text: string) => void;
  onDeleteGoal: (bucket: GoalBucket, goalId: string) => void;
  onAddGoal: (bucket: GoalBucket, text: string) => void;
  onUpdateProfile: (profileId: string, label: string, url: string) => void;
  onAddProfile: () => void;
  onUpdateNotes: (notes: string) => void;
  onOpenAlarmModal: (alarm: AlarmState, contextTitle: string, allowSchedule?: boolean) => void;
}

export const ModelCardView: React.FC<ModelCardViewProps> = ({
  model,
  nowMs,
  canDelete,
  columnWidth,
  onResizeDimensions,
  onUpdateName,
  onDeleteModel,
  onToggleGoal,
  onUpdateGoalText,
  onDeleteGoal,
  onAddGoal,
  onUpdateProfile,
  onAddProfile,
  onUpdateNotes,
  onOpenAlarmModal,
}) => {
  const palette = THEME_PALETTES[model.theme];
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(model.name);
  const [addingBucket, setAddingBucket] = useState<GoalBucket | null>(null);
  const [newGoalText, setNewGoalText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed) onUpdateName(trimmed);
    else setTitleDraft(model.name);
    setEditingTitle(false);
  };

  const commitNewGoal = (bucket: GoalBucket) => {
    const trimmed = newGoalText.trim();
    if (trimmed) {
      onAddGoal(bucket, trimmed);
    }
    setNewGoalText('');
    setAddingBucket(null);
  };

  const renderPeriodColumn = (
    title: string,
    bucket: GoalBucket,
    hasRightBorder: boolean
  ) => (
    <div
      className={`px-2.5 first:pl-0 last:pr-0 ${
        hasRightBorder ? 'border-r border-white/25' : ''
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1">
        <h4 className="text-center text-[13px] font-bold text-white flex-1">
          {title}
        </h4>
        <button
          type="button"
          onClick={() => {
            setAddingBucket(bucket);
            setNewGoalText('');
          }}
          title={`Adicionar meta em ${title}`}
          className="rounded p-0.5 text-white/40 transition-colors hover:bg-white/10 hover:text-white"
          aria-label={`Adicionar meta ${title}`}
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
      <div className="space-y-0.5">
        {model[bucket].map((goal) => (
          <GoalCheckboxRow
            key={goal.id}
            goal={goal}
            compact
            onToggle={() => onToggleGoal(bucket, goal.id)}
            onUpdateText={(text) => onUpdateGoalText(bucket, goal.id, text)}
            onDelete={() => onDeleteGoal(bucket, goal.id)}
          />
        ))}
        {addingBucket === bucket && (
          <div className="pt-1">
            <input
              autoFocus
              type="text"
              value={newGoalText}
              onChange={(e) => setNewGoalText(e.target.value)}
              onBlur={() => commitNewGoal(bucket)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitNewGoal(bucket);
                if (e.key === 'Escape') {
                  setNewGoalText('');
                  setAddingBucket(null);
                }
              }}
              placeholder="Nova meta..."
              className="w-full rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-white placeholder-white/45 outline-none ring-1 ring-[#4CC2FF]"
            />
          </div>
        )}
      </div>
    </div>
  );

  const cardRef = React.useRef<HTMLDivElement>(null);

  const startCornerResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = columnWidth;
    const startHeight = cardRef.current?.getBoundingClientRect().height ?? (model.minHeight || 400);

    const onPointerMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const nextWidth = Math.max(360, Math.min(1100, Math.round(startWidth + dx)));
      const nextHeight = Math.max(320, Math.min(1400, Math.round(startHeight + dy)));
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
    <div className={`rounded-[8px] p-2.5 shadow-sm ${palette.columnBg}`}>
      <div
        ref={cardRef}
        style={model.minHeight ? { minHeight: `${model.minHeight}px` } : undefined}
        className={`relative flex flex-col rounded-[6px] border px-4 py-3.5 text-white ${palette.cardBg} ${palette.cardBorder}`}
      >
        {/* Card Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="group flex min-w-0 flex-1 items-center gap-1.5">
            {editingTitle ? (
              <div className="flex items-center gap-1">
                <input
                  autoFocus
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onBlur={commitTitle}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitTitle();
                    if (e.key === 'Escape') {
                      setTitleDraft(model.name);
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
              <>
                <h3
                  onDoubleClick={() => setEditingTitle(true)}
                  title="Duplo clique para renomear"
                  className="truncate text-[19px] font-bold tracking-tight text-white"
                >
                  {model.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  className="rounded p-1 text-white/40 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/10 hover:text-white"
                  title="Renomear modelo"
                  aria-label="Renomear modelo"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                {canDelete && (
                  confirmDelete ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={onDeleteModel}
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
                      title="Excluir cartão"
                      aria-label="Excluir cartão"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )
                )}
              </>
            )}
          </div>

          <AlarmButton
            alarm={model.headerAlarm}
            nowMs={nowMs}
            size="md"
            onClick={() => onOpenAlarmModal(model.headerAlarm, model.name)}
          />
        </div>

        {/* Metas Diárias */}
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between">
            <h4 className="text-[13px] font-bold text-white">metas diarias</h4>
            <button
              type="button"
              onClick={() => {
                setAddingBucket('dailyGoals');
                setNewGoalText('');
              }}
              title="Adicionar meta diária"
              className="rounded p-0.5 text-white/45 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Adicionar meta diária"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-0.5">
            {model.dailyGoals.map((goal) => (
              <GoalCheckboxRow
                key={goal.id}
                goal={goal}
                onToggle={() => onToggleGoal('dailyGoals', goal.id)}
                onUpdateText={(text) => onUpdateGoalText('dailyGoals', goal.id, text)}
                onDelete={() => onDeleteGoal('dailyGoals', goal.id)}
              />
            ))}
            {addingBucket === 'dailyGoals' && (
              <div className="pt-1">
                <input
                  autoFocus
                  type="text"
                  value={newGoalText}
                  onChange={(e) => setNewGoalText(e.target.value)}
                  onBlur={() => commitNewGoal('dailyGoals')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitNewGoal('dailyGoals');
                    if (e.key === 'Escape') {
                      setNewGoalText('');
                      setAddingBucket(null);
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

        {/* Semanal | Quinzenal | Mensal */}
        <div className="mb-4 grid grid-cols-3">
          {renderPeriodColumn('Semanal', 'weeklyGoals', true)}
          {renderPeriodColumn('Quinzenal', 'biweeklyGoals', true)}
          {renderPeriodColumn('Mensal', 'monthlyGoals', false)}
        </div>

        {/* Perfis */}
        <div className="mb-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <h4 className="text-[13px] font-bold text-white">Perfis</h4>
            <button
              type="button"
              onClick={onAddProfile}
              title="Adicionar novo perfil"
              className="rounded p-0.5 text-white/45 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Adicionar novo perfil"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {model.profiles.map((prof, idx) => (
              <ProfileBar
                key={prof.id}
                profile={prof}
                nowMs={nowMs}
                compact
                alarmIdleLabel="ALARME"
                contextTitle={`${model.name} · Perfil ${idx + 1}`}
                onUpdateProfile={(label, url) => onUpdateProfile(prof.id, label, url)}
                onOpenAlarmModal={onOpenAlarmModal}
              />
            ))}
          </div>
        </div>

        {/* Observações */}
        <div className="flex flex-1 flex-col">
          <h4 className="mb-1 text-[13px] font-bold text-white">Observações</h4>
          <textarea
            rows={2}
            value={model.notes}
            onChange={(e) => onUpdateNotes(e.target.value)}
            placeholder="Digite seu texto aqui"
            className="min-h-[52px] w-full max-w-full flex-1 resize rounded bg-transparent px-1 py-1 text-[12px] text-white/90 placeholder-white/60 outline-none transition-colors focus:bg-white/5 focus:ring-1 focus:ring-white/25"
          />
        </div>

        {/* Corner Resize Grip (Vertical + Horizontal) */}
        <div
          onPointerDown={startCornerResize}
          onDoubleClick={() => onResizeDimensions(515, undefined)}
          title="Arraste para redimensionar horizontal e verticalmente (duplo clique para padrão)"
          className="absolute right-1 bottom-1 flex h-4 w-4 cursor-nwse-resize items-end justify-end p-0.5 text-white/35 transition-colors hover:text-white/85"
          aria-label="Redimensionar cartão"
        >
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M11 5L5 11M11 9L9 11" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </div>
  );
};
