import { LocalStorage, showHUD } from "@raycast/api";
import { appendTimeToTask, formatDuration, TimerState } from "./utils";

const TIMER_STATE_KEY = "noteplan-timer-state";

export default async function Command() {
  try {
    // Get the running timer state
    const stateJson = await LocalStorage.getItem<string>(TIMER_STATE_KEY);

    if (!stateJson) {
      await showHUD("❌ No timer running");
      return;
    }

    const timerState: TimerState = JSON.parse(stateJson);
    const endTime = Date.now();

    // Append the tracked time to the task
    await appendTimeToTask(
      timerState.projectPath,
      timerState.taskLine,
      timerState.startTime,
      endTime,
      timerState.accumulatedSeconds || 0,
    );

    // Clear the timer state
    await LocalStorage.removeItem(TIMER_STATE_KEY);

    // Calculate and display duration
    const duration = formatDuration(timerState.startTime, endTime);

    await showHUD(`✅ Timer stopped - Tracked ${duration}`);
  } catch (error) {
    console.error("Error stopping timer:", error);
    await showHUD(`❌ Failed to stop timer: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}
