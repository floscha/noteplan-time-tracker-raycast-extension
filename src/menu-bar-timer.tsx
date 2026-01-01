import { MenuBarExtra, LocalStorage, Icon, open } from "@raycast/api";
import { useEffect, useState } from "react";
import { formatDurationMenuBar, TimerState } from "./utils";

const TIMER_STATE_KEY = "noteplan-timer-state";

export default function Command() {
  const [timerState, setTimerState] = useState<TimerState | null>(null);

  useEffect(() => {
    async function loadTimer() {
      try {
        const stateJson = await LocalStorage.getItem<string>(TIMER_STATE_KEY);

        if (!stateJson) {
          setTimerState(null);
          return;
        }

        const state: TimerState = JSON.parse(stateJson);
        setTimerState(state);
      } catch (err) {
        console.error("Error loading timer:", err);
        setTimerState(null);
      }
    }

    loadTimer();
  }, []);

  // If no timer is running, show minimal menu bar
  if (!timerState) {
    return (
      <MenuBarExtra icon={Icon.Clock} tooltip="No timer running">
        <MenuBarExtra.Item
          title="Start Timer"
          onAction={() => open("raycast://extensions/floscha/noteplan-time-tracker/start-noteplan-timer")}
        />
      </MenuBarExtra>
    );
  }

  // Calculate duration on each render (component re-renders every second due to interval: "1s")
  const currentSessionSeconds = Math.floor((Date.now() - timerState.startTime) / 1000);
  const accumulatedSeconds = timerState.accumulatedSeconds || 0;
  const totalSeconds = accumulatedSeconds + currentSessionSeconds;

  // Format current session duration
  const currentDuration = formatDurationMenuBar(timerState.startTime, Date.now());

  // Format total duration (accumulated + current)
  const totalHours = Math.floor(totalSeconds / 3600);
  const totalMinutes = Math.floor((totalSeconds % 3600) / 60);
  const totalSecondsRemainder = totalSeconds % 60;
  const pad = (num: number) => num.toString().padStart(2, "0");
  const totalDuration =
    totalHours > 0
      ? `${totalHours}:${pad(totalMinutes)}:${pad(totalSecondsRemainder)}`
      : `${pad(totalMinutes)}:${pad(totalSecondsRemainder)}`;

  const menuBarTitle = `${totalDuration} - ${timerState.projectName}`;

  return (
    <MenuBarExtra icon={Icon.Clock} title={menuBarTitle} tooltip={`Tracking: ${timerState.taskText}`}>
      <MenuBarExtra.Section title="Current Timer">
        <MenuBarExtra.Item title={`Project: ${timerState.projectName}`} />
        <MenuBarExtra.Item title={`Task: ${timerState.taskText}`} />
        <MenuBarExtra.Item title={`Current Session: ${currentDuration}`} />
        {accumulatedSeconds > 0 && (
          <MenuBarExtra.Item
            title={`Previously Recorded: ${formatDurationMenuBar(0, accumulatedSeconds * 1000)}`}
          />
        )}
        <MenuBarExtra.Item title={`Total Time: ${totalDuration}`} />
      </MenuBarExtra.Section>
      <MenuBarExtra.Section>
        <MenuBarExtra.Item
          title="Stop Timer"
          icon={Icon.Stop}
          onAction={() => open("raycast://extensions/floscha/noteplan-time-tracker/stop-noteplan-timer")}
        />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
