import { LocalStorage, showHUD, popToRoot } from "@raycast/api";
import { useEffect, useState } from "react";
import { TimerState, appendTimeToTask, formatDuration } from "./utils";
import StartTimerCommand from "./start-noteplan-timer";

const TIMER_STATE_KEY = "noteplan-timer-state";

export default function Command() {
  const [timerState, setTimerState] = useState<TimerState | null | undefined>(undefined);
  const [shouldClose, setShouldClose] = useState(false);

  useEffect(() => {
    async function checkTimerState() {
      try {
        const stateJson = await LocalStorage.getItem<string>(TIMER_STATE_KEY);

        if (stateJson) {
          // Timer is running - stop it
          const state: TimerState = JSON.parse(stateJson);
          const endTime = Date.now();

          await appendTimeToTask(
            state.projectPath,
            state.taskLine,
            state.startTime,
            endTime,
            state.accumulatedSeconds || 0,
          );

          await LocalStorage.removeItem(TIMER_STATE_KEY);

          const duration = formatDuration(state.startTime, endTime);
          await showHUD(`✅ Timer stopped - Tracked ${duration}`);

          // Signal that we should close
          setShouldClose(true);
        } else {
          // No timer running - show start timer UI
          setTimerState(null);
        }
      } catch (err) {
        console.error("Error checking timer state:", err);
        await showHUD(`❌ Error: ${err instanceof Error ? err.message : "Unknown error"}`);
        setShouldClose(true);
      }
    }

    checkTimerState();
  }, []);

  useEffect(() => {
    if (shouldClose) {
      popToRoot({ clearSearchBar: true });
    }
  }, [shouldClose]);

  // If still checking timer state or should close, don't render anything
  if (timerState === undefined || shouldClose) {
    return null;
  }

  // Timer is not running, show the start timer UI
  return <StartTimerCommand />;
}
