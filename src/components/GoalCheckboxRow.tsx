import React, { useState, useRef, useEffect } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { GoalItem } from '../types/board';

interface GoalCheckboxRowProps {
  goal: GoalItem;
  compact?: boolean;
  onToggle: () => void;
  onUpdateText: (text: string) => void;
  onDelete: () => void;
}

export const GoalCheckboxRow: React.FC<GoalCheckboxRowProps> = ({
  goal,
  compact = false,
  onToggle,
  onUpdateText,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(goal.text);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(goal.text);
  }, [goal.text]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const commitEdit = () => {
    const trimmed = draft.trim();
    if (trimmed) {
      onUpdateText(trimmed);
    } else {
      setDraft(goal.text);
    }
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-1.5 py-0.5">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitEdit();
            if (e.key === 'Escape') {
              setDraft(goal.text);
              setIsEditing(false);
            }
          }}
          className="w-full rounded bg-white/10 px-1.5 py-0.5 text-xs text-white outline-none ring-1 ring-[#4CC2FF]"
          aria-label="Editar meta"
        />
      </div>
    );
  }

  return (
    <div className="group flex items-start justify-between gap-1.5 py-[3px]">
      <button
        type="button"
        onClick={onToggle}
        className="flex min-w-0 flex-1 items-start gap-2 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4CC2FF] rounded-sm"
        aria-pressed={goal.completed}
      >
        <span
          className={`mt-[2px] flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-[3px] border transition-colors duration-150 ${
            goal.completed
              ? 'border-[#6B7280] bg-white/5 text-[#9CA3AF]'
              : 'border-white/85 bg-transparent group-hover:border-white'
          }`}
        >
          {goal.completed && <Check className="h-3 w-3 stroke-[2.75]" />}
        </span>
        <span
          onDoubleClick={(e) => {
            e.stopPropagation();
            setIsEditing(true);
          }}
          title="Clique para concluir · Duplo clique para editar"
          className={`leading-[1.35] transition-colors duration-150 ${
            compact ? 'text-[11.5px]' : 'text-[12.5px]'
          } ${
            goal.completed
              ? 'text-[#7B8494] line-through decoration-[#7B8494]/90'
              : 'text-white/95 group-hover:text-white'
          }`}
        >
          {goal.text}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="rounded p-0.5 text-white/50 hover:bg-white/10 hover:text-white"
          title="Editar texto"
          aria-label="Editar texto da meta"
        >
          <Pencil className="h-2.5 w-2.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded p-0.5 text-white/50 hover:bg-red-500/20 hover:text-red-300"
          title="Remover meta"
          aria-label="Remover meta"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};
