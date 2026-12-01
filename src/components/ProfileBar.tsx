import React, { useState, useRef, useEffect } from 'react';
import { ExternalLink, Pencil, Check, X } from 'lucide-react';
import { ProfileLink, AlarmState } from '../types/board';
import { AlarmButton } from './AlarmButton';

interface ProfileBarProps {
  profile: ProfileLink;
  nowMs: number;
  compact?: boolean;
  alarmIdleLabel?: string;
  onUpdateProfile: (label: string, url: string) => void;
  onOpenAlarmModal: (alarm: AlarmState, contextTitle: string, allowSchedule?: boolean) => void;
  contextTitle: string;
}

export const ProfileBar: React.FC<ProfileBarProps> = ({
  profile,
  nowMs,
  compact = false,
  alarmIdleLabel,
  onUpdateProfile,
  onOpenAlarmModal,
  contextTitle,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [urlDraft, setUrlDraft] = useState(profile.url);
  const [labelDraft, setLabelDraft] = useState(profile.label);
  const containerRef = useRef<HTMLDivElement>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setUrlDraft(profile.url);
    setLabelDraft(profile.label);
  }, [profile.url, profile.label]);

  useEffect(() => {
    if (isEditing && labelInputRef.current) {
      labelInputRef.current.focus();
      labelInputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsEditing(false);
        setUrlDraft(profile.url);
        setLabelDraft(profile.label);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isEditing, profile.url, profile.label]);

  const commit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanUrl = urlDraft.trim();
    const cleanLabel = labelDraft.trim() || 'link do perfil';
    onUpdateProfile(cleanLabel, cleanUrl);
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setUrlDraft(profile.url);
    setLabelDraft(profile.label);
    setIsEditing(false);
  };

  const normalizedHref = (() => {
    if (!profile.url) return '';
    if (/^https?:\/\//i.test(profile.url)) return profile.url;
    return `https://${profile.url}`;
  })();

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`group flex items-center justify-between gap-1 rounded-[4px] bg-[#1976D2] transition-colors hover:bg-[#1E81E3] ${
          compact ? 'px-1.5 py-1' : 'px-2 py-1'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {normalizedHref ? (
            <a
              href={normalizedHref}
              target="_blank"
              rel="noopener noreferrer"
              title={`Abrir ${normalizedHref}`}
              className="flex min-w-0 items-center gap-1 truncate text-[10.5px] font-semibold text-white hover:underline"
            >
              <span className="truncate">{profile.label}</span>
              <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-85" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              title="Clique para nomear e adicionar o link do perfil"
              className="truncate text-left text-[10.5px] font-semibold text-white/95 hover:text-white"
            >
              {profile.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            title="Editar nome e link do perfil"
            className="hidden shrink-0 rounded p-0.5 text-white/80 group-hover:inline-flex group-focus-within:inline-flex hover:bg-white/15 hover:text-white"
            aria-label="Editar nome e link do perfil"
          >
            <Pencil className="h-2.5 w-2.5" />
          </button>
        </div>

        <AlarmButton
          alarm={profile.alarm}
          nowMs={nowMs}
          size="sm"
          idleLabel={alarmIdleLabel}
          onClick={() => onOpenAlarmModal(profile.alarm, contextTitle, true)}
        />
      </div>

      {/* Popover to name the link and set destination URL */}
      {isEditing && (
        <form
          onSubmit={commit}
          className="absolute left-0 top-full z-40 mt-1.5 w-[250px] rounded-lg border border-[#3B495E] bg-[#162030] p-2.5 text-white shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold text-white/90">
              Configurar link do perfil
            </span>
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded p-0.5 text-white/50 hover:bg-white/10 hover:text-white"
              aria-label="Fechar"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold text-slate-300">
                Nome exibido no botão
              </label>
              <input
                ref={labelInputRef}
                type="text"
                value={labelDraft}
                onChange={(e) => setLabelDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') cancelEdit();
                }}
                placeholder="Ex: TikTok 01, Insta Principal"
                className="w-full rounded border border-white/15 bg-black/30 px-2 py-1 text-[11.5px] text-white placeholder-white/40 outline-none focus:border-[#4CC2FF]"
              />
            </div>

            <div>
              <label className="mb-0.5 block text-[10px] font-semibold text-slate-300">
                Site / Link de redirecionamento
              </label>
              <input
                type="text"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') cancelEdit();
                }}
                placeholder="https://..."
                className="w-full rounded border border-white/15 bg-black/30 px-2 py-1 text-[11.5px] text-white placeholder-white/40 outline-none focus:border-[#4CC2FF]"
              />
            </div>

            <div className="flex items-center gap-1.5 pt-0.5">
              <button
                type="submit"
                className="flex flex-1 items-center justify-center gap-1 rounded bg-[#1976D2] py-1 text-[11px] font-bold text-white hover:bg-[#1E88E5]"
              >
                <Check className="h-3 w-3" />
                <span>Salvar</span>
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85 hover:bg-white/20"
              >
                Cancelar
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
