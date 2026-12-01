import React, { useState, useEffect } from 'react';
import {
  AlarmClock,
  BellOff,
  ChevronDown,
  ChevronUp,
  Clock,
  Plus,
  Save,
  SquarePen,
  VolumeX,
  X,
} from 'lucide-react';
import { ActiveTimerModalTarget, AlarmMode } from '../types/board';

interface TimerModalProps {
  target: ActiveTimerModalTarget | null;
  onClose: () => void;
  onSaveTimer: (alarmId: string, totalSeconds: number, label: string) => void;
  onSaveSchedule: (alarmId: string, dailyTimes: string[], label: string) => void;
  onSilenceSchedule: (alarmId: string) => void;
  onResetAlarm: (alarmId: string) => void;
}

function splitSeconds(totalSeconds: number) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  return { h: Math.min(99, h), m, s };
}

export const TimerModal: React.FC<TimerModalProps> = ({
  target,
  onClose,
  onSaveTimer,
  onSaveSchedule,
  onSilenceSchedule,
  onResetAlarm,
}) => {
  const [mode, setMode] = useState<AlarmMode>('timer');

  // Countdown timer state
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [seconds, setSeconds] = useState(0);

  // Daily schedule state
  const [schedHour, setSchedHour] = useState(8);
  const [schedMinute, setSchedMinute] = useState(0);
  const [dailyTimes, setDailyTimes] = useState<string[]>([]);

  const [label, setLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!target) return;
    const { currentAlarm, allowSchedule } = target;
    const initialMode: AlarmMode =
      allowSchedule && currentAlarm.mode === 'schedule' ? 'schedule' : 'timer';
    setMode(initialMode);

    if (currentAlarm.durationSeconds > 0) {
      const { h, m, s } = splitSeconds(currentAlarm.durationSeconds);
      setHours(h);
      setMinutes(m);
      setSeconds(s);
    } else {
      setHours(0);
      setMinutes(0);
      setSeconds(0);
    }

    setDailyTimes(
      currentAlarm.dailyTimes ? [...currentAlarm.dailyTimes].sort() : []
    );
    setSchedHour(8);
    setSchedMinute(0);
    setLabel(currentAlarm.label || '');
    setErrorMsg('');
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  const stepValue = (
    setter: React.Dispatch<React.SetStateAction<number>>,
    delta: number,
    max: number
  ) => {
    setErrorMsg('');
    setter((prev) => {
      const next = prev + delta;
      if (next > max) return 0;
      if (next < 0) return max;
      return next;
    });
  };

  const handleDigitInput = (
    raw: string,
    setter: React.Dispatch<React.SetStateAction<number>>,
    max: number
  ) => {
    setErrorMsg('');
    const digits = raw.replace(/\D/g, '').slice(-2);
    if (!digits) {
      setter(0);
      return;
    }
    const parsed = parseInt(digits, 10);
    setter(Math.min(max, parsed));
  };

  const formatTimeSlot = (h: number, m: number) =>
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  const handleAddScheduledTime = () => {
    setErrorMsg('');
    const slot = formatTimeSlot(schedHour, schedMinute);
    setDailyTimes((prev) => {
      if (prev.includes(slot)) return prev;
      return [...prev, slot].sort();
    });
  };

  const handleRemoveScheduledTime = (slot: string) => {
    setErrorMsg('');
    setDailyTimes((prev) => prev.filter((t) => t !== slot));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedLabel = label.trim() || target.contextTitle;

    if (mode === 'schedule') {
      const timesToSave =
        dailyTimes.length > 0
          ? dailyTimes
          : [formatTimeSlot(schedHour, schedMinute)];
      onSaveSchedule(target.alarmId, timesToSave, resolvedLabel);
      return;
    }

    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    if (totalSeconds <= 0) {
      setErrorMsg('Defina um tempo maior que 00:00:00.');
      return;
    }
    onSaveTimer(target.alarmId, totalSeconds, resolvedLabel);
  };

  const isActiveOrRinging = target.currentAlarm.status !== 'idle';
  const isRingingSchedule =
    target.currentAlarm.mode === 'schedule' &&
    target.currentAlarm.status === 'ringing';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="timer-modal-title"
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[390px] overflow-hidden rounded-lg border border-[#383838] bg-[#202020] text-[#F3F4F6] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-3">
          <h2 id="timer-modal-title" className="text-[20px] font-semibold tracking-tight text-white">
            {mode === 'schedule'
              ? 'Alarmes durante o dia'
              : 'Adicionar novo temporizador'}
          </h2>
          {target.contextTitle && (
            <p className="mt-0.5 truncate text-xs text-neutral-400">
              {target.contextTitle}
            </p>
          )}

          {/* Mode switcher (Cronômetro vs Horários do dia) */}
          {target.allowSchedule && (
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-md border border-[#383838] bg-[#171717] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('timer');
                  setErrorMsg('');
                }}
                className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'timer'
                    ? 'bg-[#2E2E2E] text-white shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Cronômetro</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('schedule');
                  setErrorMsg('');
                }}
                className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'schedule'
                    ? 'bg-[#2E2E2E] text-[#4CC2FF] shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <AlarmClock className="h-3.5 w-3.5" />
                <span>Horários do dia</span>
              </button>
            </div>
          )}
        </div>

        {/* Mode Content */}
        {mode === 'timer' ? (
          <div className="px-6 py-2">
            {/* Up arrows */}
            <div className="grid grid-cols-3 px-3 pb-1.5">
              <button
                type="button"
                onClick={() => stepValue(setHours, 1, 99)}
                className="flex h-8 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Aumentar horas"
              >
                <ChevronUp className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => stepValue(setMinutes, 1, 59)}
                className="flex h-8 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Aumentar minutos"
              >
                <ChevronUp className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => stepValue(setSeconds, 1, 59)}
                className="flex h-8 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Aumentar segundos"
              >
                <ChevronUp className="h-5 w-5" />
              </button>
            </div>

            {/* Digital display */}
            <div className="flex items-center justify-center rounded-md border border-[#3D3D3D] bg-[#2C2C2C] px-4 py-3.5 shadow-inner">
              <input
                type="text"
                inputMode="numeric"
                value={String(hours).padStart(2, '0')}
                onChange={(e) => handleDigitInput(e.target.value, setHours, 99)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    stepValue(setHours, 1, 99);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    stepValue(setHours, -1, 99);
                  }
                }}
                aria-label="Horas"
                className="w-[74px] bg-transparent text-center font-mono text-[42px] font-bold leading-none tabular-nums text-neutral-200 outline-none focus:text-white"
              />
              <span className="pb-1 font-mono text-[38px] font-bold leading-none text-neutral-400 select-none">
                :
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={String(minutes).padStart(2, '0')}
                onChange={(e) => handleDigitInput(e.target.value, setMinutes, 59)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    stepValue(setMinutes, 1, 59);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    stepValue(setMinutes, -1, 59);
                  }
                }}
                aria-label="Minutos"
                className="w-[74px] bg-transparent text-center font-mono text-[42px] font-bold leading-none tabular-nums text-neutral-200 outline-none focus:text-white"
              />
              <span className="pb-1 font-mono text-[38px] font-bold leading-none text-neutral-400 select-none">
                :
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={String(seconds).padStart(2, '0')}
                onChange={(e) => handleDigitInput(e.target.value, setSeconds, 59)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    stepValue(setSeconds, 1, 59);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    stepValue(setSeconds, -1, 59);
                  }
                }}
                aria-label="Segundos"
                className="w-[74px] bg-transparent text-center font-mono text-[42px] font-bold leading-none tabular-nums text-neutral-200 outline-none focus:text-white"
              />
            </div>

            {/* Down arrows */}
            <div className="grid grid-cols-3 px-3 pt-1.5">
              <button
                type="button"
                onClick={() => stepValue(setHours, -1, 99)}
                className="flex h-8 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Diminuir horas"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => stepValue(setMinutes, -1, 59)}
                className="flex h-8 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Diminuir minutos"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => stepValue(setSeconds, -1, 59)}
                className="flex h-8 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Diminuir segundos"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <p className="mt-1 text-center text-xs font-medium text-red-400">
                {errorMsg}
              </p>
            )}
          </div>
        ) : (
          <div className="px-6 py-2">
            {/* Hour : Minute Picker + Add Button */}
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div className="grid grid-cols-2 px-2 pb-1">
                  <button
                    type="button"
                    onClick={() => stepValue(setSchedHour, 1, 23)}
                    className="flex h-6 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Aumentar hora do alarme"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepValue(setSchedMinute, 1, 59)}
                    className="flex h-6 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Aumentar minuto do alarme"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-center rounded-md border border-[#3D3D3D] bg-[#2C2C2C] px-3 py-2 shadow-inner">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={String(schedHour).padStart(2, '0')}
                    onChange={(e) => handleDigitInput(e.target.value, setSchedHour, 23)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        stepValue(setSchedHour, 1, 23);
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        stepValue(setSchedHour, -1, 23);
                      }
                    }}
                    aria-label="Hora do alarme"
                    className="w-[60px] bg-transparent text-center font-mono text-[32px] font-bold leading-none tabular-nums text-neutral-100 outline-none focus:text-white"
                  />
                  <span className="pb-1 font-mono text-[28px] font-bold leading-none text-neutral-400 select-none">
                    :
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={String(schedMinute).padStart(2, '0')}
                    onChange={(e) => handleDigitInput(e.target.value, setSchedMinute, 59)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        stepValue(setSchedMinute, 1, 59);
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        stepValue(setSchedMinute, -1, 59);
                      }
                    }}
                    aria-label="Minuto do alarme"
                    className="w-[60px] bg-transparent text-center font-mono text-[32px] font-bold leading-none tabular-nums text-neutral-100 outline-none focus:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 px-2 pt-1">
                  <button
                    type="button"
                    onClick={() => stepValue(setSchedHour, -1, 23)}
                    className="flex h-6 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Diminuir hora do alarme"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepValue(setSchedMinute, -1, 59)}
                    className="flex h-6 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Diminuir minuto do alarme"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddScheduledTime}
                className="flex shrink-0 items-center gap-1.5 rounded-md border border-[#4CC2FF]/50 bg-[#4CC2FF]/15 px-3 py-2.5 text-xs font-semibold text-[#4CC2FF] transition-colors hover:bg-[#4CC2FF]/25"
              >
                <Plus className="h-4 w-4" />
                <span>Adicionar</span>
              </button>
            </div>

            {/* Added Daily Times List */}
            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-neutral-400">
                <span>Horários configurados ({dailyTimes.length})</span>
                {dailyTimes.length === 0 && (
                  <span className="text-neutral-500">Ex: 08:00, 12:00, 18:00</span>
                )}
              </div>

              {dailyTimes.length > 0 ? (
                <div className="flex max-h-[110px] flex-wrap gap-1.5 overflow-y-auto rounded-md border border-[#333333] bg-[#181818] p-2">
                  {dailyTimes.map((slot) => (
                    <div
                      key={slot}
                      className="inline-flex items-center gap-1.5 rounded bg-[#2B2B2B] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-white ring-1 ring-white/10"
                    >
                      <span>{slot}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveScheduledTime(slot)}
                        className="rounded p-0.5 text-neutral-400 hover:bg-white/10 hover:text-red-400"
                        aria-label={`Remover horário ${slot}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-[#383838] bg-[#191919] px-3 py-2.5 text-center text-xs text-neutral-400">
                  Adicione um ou mais horários acima ou clique em Salvar para usar{' '}
                  <span className="font-mono font-semibold text-neutral-200">
                    {formatTimeSlot(schedHour, schedMinute)}
                  </span>
                  .
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="mt-2 text-center text-xs font-medium text-red-400">
                {errorMsg}
              </p>
            )}
          </div>
        )}

        {/* Name input row */}
        <div className="px-6 pt-3 pb-5">
          <div className="flex items-center gap-3">
            <SquarePen className="h-[18px] w-[18px] shrink-0 text-neutral-300" />
            <div className="relative flex-1">
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={
                  mode === 'schedule' ? 'Nome do Alarme' : 'Nome do Cronômetro'
                }
                className="w-full rounded-t-[4px] border border-[#383838] border-b-2 border-b-[#4CC2FF] bg-[#292929] py-2 pr-8 pl-3 text-[13.5px] text-white placeholder-neutral-300 outline-none focus:bg-[#2F2F2F]"
              />
              {label && (
                <button
                  type="button"
                  onClick={() => setLabel('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-neutral-400 hover:bg-white/10 hover:text-white"
                  aria-label="Limpar nome"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#323232] bg-[#1C1C1C] px-6 py-4">
          {isRingingSchedule && (
            <button
              type="button"
              onClick={() => {
                onSilenceSchedule(target.alarmId);
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-[5px] bg-amber-500 px-4 py-2 text-[13.5px] font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
            >
              <VolumeX className="h-4 w-4" />
              <span>Silenciar (manter próximos horários)</span>
            </button>
          )}

          <button
            type="submit"
            className="flex flex-1 items-center justify-center gap-2 rounded-[5px] bg-[#4CC2FF] px-4 py-2 text-[13.5px] font-semibold text-[#0B1218] transition-colors hover:bg-[#66CCFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Save className="h-4 w-4" />
            <span>Salvar</span>
          </button>

          {isActiveOrRinging && (
            <button
              type="button"
              onClick={() => {
                onResetAlarm(target.alarmId);
                onClose();
              }}
              className="flex items-center justify-center gap-1.5 rounded-[5px] bg-red-600/90 px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
              title="Parar e zerar este alarme"
            >
              <BellOff className="h-3.5 w-3.5" />
              <span>Zerar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex flex-1 items-center justify-center gap-2 rounded-[5px] border border-[#3E3E3E] bg-[#303030] px-4 py-2 text-[13.5px] font-medium text-neutral-100 transition-colors hover:bg-[#3B3B3B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-4 w-4" />
            <span>Cancelar</span>
          </button>
        </div>
      </form>
    </div>
  );
};
