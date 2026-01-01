import { List, showToast, Toast, LocalStorage, Action, ActionPanel, Icon, closeMainWindow } from "@raycast/api";
import { useEffect, useState } from "react";
import { getProjects, getTasks, Project, Task, TimerState, getTaskAccumulatedTime } from "./utils";

const TIMER_STATE_KEY = "noteplan-timer-state";

export default function Command() {
  const [isLoading, setIsLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasRunningTimer, setHasRunningTimer] = useState(false);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    async function checkTimerAndLoadProjects() {
      try {
        // Check if there's already a running timer
        const existingState = await LocalStorage.getItem<string>(TIMER_STATE_KEY);
        if (existingState) {
          setHasRunningTimer(true);
          setError("Timer already running. Stop the current timer before starting a new one.");
          setIsLoading(false);
          return;
        }

        // Load projects
        const loadedProjects = await getProjects();
        if (loadedProjects.length === 0) {
          setError("No projects found. Create files with #project tag in NotePlan.");
        }
        setProjects(loadedProjects);
      } catch (err) {
        console.error("Error loading projects:", err);
        setError(err instanceof Error ? err.message : "Failed to load projects");
      } finally {
        setIsLoading(false);
      }
    }

    checkTimerAndLoadProjects();
  }, []);

  useEffect(() => {
    async function loadTasks() {
      if (!selectedProject) return;

      setIsLoading(true);
      try {
        const loadedTasks = await getTasks(selectedProject.path);
        if (loadedTasks.length === 0) {
          setError(`No tasks found in ${selectedProject.name}`);
        }
        setTasks(loadedTasks);
      } catch (err) {
        console.error("Error loading tasks:", err);
        setError(err instanceof Error ? err.message : "Failed to load tasks");
      } finally {
        setIsLoading(false);
      }
    }

    loadTasks();
  }, [selectedProject]);

  async function startTimer(task: Task) {
    if (!selectedProject) return;

    try {
      // Get accumulated time from the task
      const accumulatedSeconds = await getTaskAccumulatedTime(selectedProject.path, task.line);

      const timerState: TimerState = {
        projectPath: selectedProject.path,
        projectName: selectedProject.name,
        taskText: task.text,
        taskLine: task.line,
        startTime: Date.now(),
        accumulatedSeconds,
      };

      await LocalStorage.setItem(TIMER_STATE_KEY, JSON.stringify(timerState));

      await showToast({
        style: Toast.Style.Success,
        title: "Timer Started",
        message: `Tracking: ${task.text}`,
      });

      // Close the window after starting the timer
      await closeMainWindow();
    } catch (err) {
      console.error("Error starting timer:", err);
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to Start Timer",
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  if (error) {
    return (
      <List isLoading={isLoading}>
        <List.EmptyView
          icon={Icon.ExclamationMark}
          title={hasRunningTimer ? "Timer Already Running" : "Error"}
          description={error}
        />
      </List>
    );
  }

  // Show task selection if a project is selected
  if (selectedProject) {
    return (
      <List
        isLoading={isLoading}
        navigationTitle={`Select Task in ${selectedProject.name}`}
        searchBarPlaceholder="Search tasks..."
        searchText={searchText}
        onSearchTextChange={setSearchText}
      >
        <List.Item
          icon={Icon.ArrowLeft}
          title="← Back to Projects"
          actions={
            <ActionPanel>
              <Action
                title="Back to Projects"
                onAction={() => {
                  setSelectedProject(null);
                  setSearchText("");
                }}
              />
            </ActionPanel>
          }
        />
        {tasks.map((task, index) => (
          <List.Item
            key={index}
            icon={Icon.Circle}
            title={task.text}
            actions={
              <ActionPanel>
                <Action icon={Icon.Play} title="Start Timer" onAction={() => startTimer(task)} />
              </ActionPanel>
            }
          />
        ))}
      </List>
    );
  }

  // Show project selection
  return (
    <List
      isLoading={isLoading}
      navigationTitle="Select Project"
      searchBarPlaceholder="Search projects..."
      searchText={searchText}
      onSearchTextChange={setSearchText}
    >
      {projects.map((project, index) => (
        <List.Item
          key={index}
          icon={Icon.Folder}
          title={project.name}
          actions={
            <ActionPanel>
              <Action
                icon={Icon.ArrowRight}
                title="Select Project"
                onAction={() => {
                  setSelectedProject(project);
                  setSearchText("");
                }}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
