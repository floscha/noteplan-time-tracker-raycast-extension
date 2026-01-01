import { homedir } from "os";
import { readdir, readFile, writeFile, stat } from "fs/promises";
import { join } from "path";

export interface Project {
  name: string;
  path: string;
  modifiedTime: number;
}

export interface Task {
  text: string;
  line: number;
}

export interface TimerState {
  projectPath: string;
  projectName: string;
  taskText: string;
  taskLine: number;
  startTime: number;
  accumulatedSeconds: number; // Previously tracked time in seconds
}

const NOTEPLAN_DIR = join(
  homedir(),
  "Library/Containers/co.noteplan.NotePlan3/Data/Library/Application Support/co.noteplan.NotePlan3/Notes",
);

/**
 * Scans the NotePlan directory for project files containing #project tag
 * Sorts by last modified date (most recent first)
 */
export async function getProjects(): Promise<Project[]> {
  const projects: Project[] = [];

  try {
    const files = await readdir(NOTEPLAN_DIR);

    for (const file of files) {
      if (file.endsWith(".md") || file.endsWith(".txt")) {
        const filePath = join(NOTEPLAN_DIR, file);
        const content = await readFile(filePath, "utf-8");

        if (content.includes("#project")) {
          // Get file stats to retrieve modification time
          const stats = await stat(filePath);
          // Extract project name from filename (remove extension)
          const name = file.replace(/\.(md|txt)$/, "");
          projects.push({
            name,
            path: filePath,
            modifiedTime: stats.mtimeMs,
          });
        }
      }
    }
  } catch (error) {
    console.error("Error reading NotePlan directory:", error);
    throw new Error("Failed to read NotePlan directory. Make sure NotePlan is installed.");
  }

  // Sort by modification time, most recent first
  return projects.sort((a, b) => b.modifiedTime - a.modifiedTime);
}

/**
 * Parses tasks from a project file (lines starting with `* `)
 * Excludes checked tasks (- [x]) and cancelled tasks (- [-])
 */
export async function getTasks(projectPath: string): Promise<Task[]> {
  const tasks: Task[] = [];

  try {
    const content = await readFile(projectPath, "utf-8");
    const lines = content.split("\n");

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Match lines that start with optional whitespace followed by `* `
      if (/^\s*\* /.test(line)) {
        // Exclude checked tasks (- [x] or * [x]) and cancelled tasks (- [-] or * [-])
        if (/^\s*[*-]\s+\[x\]/i.test(line) || /^\s*[*-]\s+\[-\]/.test(line)) {
          continue;
        }

        // Remove the `* ` prefix for display
        const taskText = line.trim().replace(/^\*\s+/, "");

        tasks.push({
          text: taskText,
          line: i,
        });
      }
    }
  } catch (error) {
    console.error("Error reading project file:", error);
    throw new Error("Failed to read project file.");
  }

  return tasks;
}

/**
 * Extracts existing tracked time from a task line in seconds
 * Returns 0 if no time is found
 * Supports multiple formats for backwards compatibility:
 * - (⏱️hh:mm:ss) or (⏱hh:mm:ss) - current format with optional emoji variation selector
 * - (mm:ss) - minutes and seconds without emoji
 * - (Xm) - legacy minute-only format
 */
export function extractExistingTime(taskLine: string): number {
  // Try format 1: (⏱️hh:mm:ss) or (⏱hh:mm:ss) with optional space
  // \u23F1 = ⏱, \uFE0F? = optional variation selector
  const hhmmssMatch = taskLine.match(/\(\s*[\u23F1]\uFE0F?\s*(\d+):(\d+):(\d+)\s*\)/);
  if (hhmmssMatch) {
    const hours = parseInt(hhmmssMatch[1], 10);
    const minutes = parseInt(hhmmssMatch[2], 10);
    const seconds = parseInt(hhmmssMatch[3], 10);
    return hours * 3600 + minutes * 60 + seconds;
  }

  // Try format 2: (mm:ss) without hours or emoji
  const mmssMatch = taskLine.match(/\(\s*(\d+):(\d+)\s*\)/);
  if (mmssMatch) {
    const minutes = parseInt(mmssMatch[1], 10);
    const seconds = parseInt(mmssMatch[2], 10);
    return minutes * 60 + seconds;
  }

  // Try format 3: (Xm) - legacy minute format
  const minMatch = taskLine.match(/\(\s*(\d+)m\s*\)/i);
  if (minMatch) {
    const minutes = parseInt(minMatch[1], 10);
    return minutes * 60;
  }

  return 0;
}

/**
 * Gets the accumulated time for a specific task
 */
export async function getTaskAccumulatedTime(projectPath: string, taskLine: number): Promise<number> {
  try {
    const content = await readFile(projectPath, "utf-8");
    const lines = content.split("\n");

    if (taskLine >= lines.length) {
      return 0;
    }

    return extractExistingTime(lines[taskLine]);
  } catch (error) {
    console.error("Error reading task accumulated time:", error);
    return 0;
  }
}

/**
 * Appends tracked time to a specific line in a file in format "(⏱️ hh:mm:ss)"
 * If time already exists, it replaces it with the new total time
 */
export async function appendTimeToTask(
  projectPath: string,
  taskLine: number,
  startTime: number,
  endTime: number,
  accumulatedSeconds: number = 0,
): Promise<void> {
  try {
    const content = await readFile(projectPath, "utf-8");
    const lines = content.split("\n");

    if (taskLine >= lines.length) {
      throw new Error("Task line number is out of range.");
    }

    // Calculate new session duration in seconds
    const sessionDurationMs = endTime - startTime;
    const sessionSeconds = Math.floor(sessionDurationMs / 1000);

    // Total time = accumulated time + new session time
    const totalSeconds = accumulatedSeconds + sessionSeconds;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const pad = (num: number) => num.toString().padStart(2, "0");

    // Always use full hh:mm:ss format with zero-padding
    const timeString = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

    // Remove existing time if present (supports multiple formats for backwards compatibility)
    let taskLineText = lines[taskLine];
    // Format 1: (⏱️hh:mm:ss) or (⏱hh:mm:ss) with optional space
    taskLineText = taskLineText.replace(/\s*\(\s*[\u23F1]\uFE0F?\s*\d+:\d+:\d+\s*\)\s*$/, "");
    // Format 2: (mm:ss) without emoji
    taskLineText = taskLineText.replace(/\s*\(\s*\d+:\d+\s*\)\s*$/, "");
    // Format 3: (Xm) - legacy minute format
    taskLineText = taskLineText.replace(/\s*\(\s*\d+m\s*\)\s*$/i, "");
    // Append new normalized time format
    lines[taskLine] = taskLineText + ` (⏱️${timeString})`;

    // Write back to file
    await writeFile(projectPath, lines.join("\n"), "utf-8");
  } catch (error) {
    console.error("Error appending time to task:", error);
    throw new Error("Failed to append time to task.");
  }
}

/**
 * Formats duration in mm:ss or hh:mm:ss format
 */
export function formatDuration(startTime: number, endTime: number): string {
  const durationMs = endTime - startTime;
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (num: number) => num.toString().padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  } else {
    return `${pad(minutes)}:${pad(seconds)}`;
  }
}

/**
 * Formats duration in mm:ss or hh:mm:ss format for menu bar display
 * Always shows at least mm:ss format
 */
export function formatDurationMenuBar(startTime: number, endTime: number): string {
  const durationMs = endTime - startTime;
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (num: number) => num.toString().padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  } else {
    // Always show mm:ss format, even if minutes are 0
    return `${pad(minutes)}:${pad(seconds)}`;
  }
}
