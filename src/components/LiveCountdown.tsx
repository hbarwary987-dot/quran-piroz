import React, { useEffect, useState } from 'react';

interface LiveCountdownProps {
  /** Target prayer time formatted as HH:MM (24-hour). */
  targetTime: string;
  className?: string;
  /** Called once when the target time is reached so the parent can immediately advance state. */
  onRollover?: () => void;
}

function computeRemaining(targetTime: string): { text: string; diffSecs: number } {
  const [hStr, mStr] = targetTime.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) {
    return { text: '--:--:--', diffSecs: 60 };
  }
  const now = new Date();
  const nowSecs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  let targetSecs = h * 3600 + m * 60;
  if (targetSecs <= nowSecs) {
    targetSecs += 24 * 3600;
  }
  const diff = Math.max(0, targetSecs - nowSecs);
  const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const secs = String(diff % 60).padStart(2, '0');
  return { text: `${hrs}:${mins}:${secs}`, diffSecs: diff };
}

/**
 * Isolated 1-second prayer countdown leaf component.
 * Updates only this text node so large parent views never re-render every second.
 */
export const LiveCountdown: React.FC<LiveCountdownProps> = React.memo(
  ({ targetTime, className = '', onRollover }) => {
    const [display, setDisplay] = useState<string>(() => computeRemaining(targetTime).text);

    useEffect(() => {
      let lastDiff = computeRemaining(targetTime).diffSecs;
      const tick = () => {
        const { text, diffSecs } = computeRemaining(targetTime);
        setDisplay(text);
        if (onRollover && (diffSecs === 0 || diffSecs > lastDiff + 60)) {
          onRollover();
        }
        lastDiff = diffSecs;
      };
      tick();
      const id = window.setInterval(tick, 1000);
      const onVis = () => {
        if (document.visibilityState === 'visible') tick();
      };
      document.addEventListener('visibilitychange', onVis);
      return () => {
        window.clearInterval(id);
        document.removeEventListener('visibilitychange', onVis);
      };
    }, [targetTime, onRollover]);

    return (
      <span className={className} dir="ltr">
        {display}
      </span>
    );
  }
);

LiveCountdown.displayName = 'LiveCountdown';
