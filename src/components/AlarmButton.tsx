import React from 'react';
import { AlarmClock, BellRing, Clock } from 'lucide-react';
import { AlarmState } from '../types/board';

interface AlarmButtonProps {
  alarm: AlarmState;
  nowMs: number;
  size?: 'sm' | 'md';
  idleLabel?: string;
  onClick: () => void;
}

export function formatSecondsHMS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

function getNextScheduledTime(dailyTimes: string[], nowMs: number): string {
  if (!dailyTimes.length) return '';
  const sorted = [...dailyTimes].sort();
  const d = new Date(nowMs);
  const currentHHMM = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const upcoming = sorted.find((t) => t > currentHHMM);
  return upcoming ?? sorted[0];
}

export const AlarmButton: React.FC<AlarmButtonProps> = ({
  alarm,
  nowMs,
  size = 'md',
  idleLabel = 'ADICIONAR ALARME',
  onClick,
}) => {
  const isSchedule = alarm.mode === 'schedule';
  const remainingSeconds =
    !isSchedule && alarm.status === 'running' && alarm.endsAt !== null
      ? Math.max(0, Math.ceil((alarm.endsAt - nowMs) / 1000))
      : 0;

  const isRinging =
    alarm.status === 'ringing' ||
    (!isSchedule &&
      alarm.status === 'running' &&
      alarm.endsAt !== null &&
      remainingSeconds <= 0);

  const isSmall = size === 'sm';

  if (isRinging) {
    const ringingText =
      isSchedule && alarm.ringingTimeLabel ? `${alarm.ringingTimeLabel}!` : '00:00:00';
    return (
      <button
        type="button"
        onClick={onClick}
        title={
          alarm.label
            ? `${alarm.label} — Alarme disparado! Clique para gerenciar`
            : 'Alarme disparado! Clique para gerenciar'
        }
        className={`animate-alarm-blink inline-flex shrink-0 items-center justify-center gap-1 rounded-full font-mono font-bold uppercase tracking-tight whitespace-nowrap transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 ${
          isSmall ? 'px-1.5 py-[2px] text-[9px]' : 'px-2.5 py-1 text-[10.5px]'
        }`}
      >
        <span>{ringingText}</span>
        <BellRing className={isSmall ? 'h-2.5 w-2.5 shrink-0' : 'h-3 w-3 shrink-0'} />
      </button>
    );
  }

  if (alarm.status === 'running') {
    if (isSchedule && alarm.dailyTimes && alarm.dailyTimes.length > 0) {
      const nextTime = getNextScheduledTime(alarm.dailyTimes, nowMs);
      const extraCount = alarm.dailyTimes.length - 1;
      const scheduleList = [...alarm.dailyTimes].sort().join(', ');

      return (
        <button
          type="button"
          onClick={onClick}
          title={`${alarm.label ? `${alarm.label} · ` : ''}Horários do dia: ${scheduleList}`}
          className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-full bg-[#E9B949] font-mono font-bold text-[#141A23] shadow-sm ring-1 ring-amber-200/70 whitespace-nowrap transition-colors hover:bg-[#F4C85D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            isSmall ? 'px-1.5 py-[2px] text-[9px]' : 'px-2.5 py-1 text-[10.5px]'
          }`}
        >
          <span className="tabular-nums">
            {nextTime}
            {extraCount > 0 ? ` +${extraCount}` : ''}
          </span>
          <AlarmClock className={isSmall ? 'h-2.5 w-2.5 shrink-0' : 'h-3 w-3 shrink-0'} />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={onClick}
        title={alarm.label ? `${alarm.label} — Clique para ajustar` : 'Cronômetro em execução'}
        className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-full bg-[#E9B949] font-mono font-bold text-[#141A23] shadow-sm ring-1 ring-amber-200/70 whitespace-nowrap transition-colors hover:bg-[#F4C85D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
          isSmall ? 'px-1.5 py-[2px] text-[9px]' : 'px-2.5 py-1 text-[10.5px]'
        }`}
      >
        <span className="tabular-nums">{formatSecondsHMS(remainingSeconds)}</span>
        <Clock className={isSmall ? 'h-2.5 w-2.5 shrink-0' : 'h-3 w-3 shrink-0'} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-full bg-[#E9B949] font-extrabold uppercase tracking-tight text-[#141A23] shadow-sm whitespace-nowrap transition-colors duration-150 hover:bg-[#F4C85D] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        isSmall ? 'px-1.5 py-[2px] text-[8px]' : 'px-2.5 py-1 text-[10px]'
      }`}
    >
      <span>{idleLabel}</span>
      <Clock className={isSmall ? 'h-2.5 w-2.5 shrink-0' : 'h-3 w-3 shrink-0'} />
    </button>
  );
};
