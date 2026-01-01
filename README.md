# NotePlan Time Tracker for Raycast

A Raycast extension that seamlessly integrates time tracking with your NotePlan tasks. Track time directly from Raycast and automatically log durations to your NotePlan projects.

## Features

- **Smart Toggle Timer** - One command to start or stop your timer
- **Menu Bar Timer** - See your running timer at a glance in the macOS menu bar
- **Native Raycast UI** - Beautiful, searchable interface for selecting projects and tasks
- **Automatic Logging** - Time is automatically appended to your NotePlan tasks
- **Persistent State** - Timers survive Raycast restarts

## Commands

### Toggle NotePlan Timer
The quickest way to control your timer - starts a timer if none is running, stops it if one is active.

**Usage:**
1. Invoke the command
2. If no timer is running: select a project and task to start tracking
3. If a timer is running: press Enter to stop and log the time

### Start NotePlan Timer
Manually start tracking time on a NotePlan task.

**Usage:**
1. Search and select a project (any `.md` or `.txt` file with `#project` tag)
2. Search and select a task from that project
3. Timer starts automatically and the window closes

### Stop NotePlan Timer
Stop the currently running timer and log the duration to your NotePlan task.

**Usage:**
1. View your running timer details
2. Press Enter to stop and log the time
3. Time is appended to your task in the format `(⏱️hh:mm:ss)`
4. If the task already has tracked time, the new time is added to the existing total

### Menu Bar Timer
Displays your running timer in the macOS menu bar with live updates every second.

**Features:**
- Shows elapsed time in the menu bar
- Click to see project, task, and duration details
- Quick access to stop the timer
- When no timer is running, provides quick access to start one

## Installation

### Prerequisites
- macOS or Windows
- [Raycast](https://raycast.com/) installed
- [NotePlan 3](https://noteplan.co/) installed and configured

### Install from Raycast Store
1. Open Raycast
2. Search for "NotePlan Time Tracker"
3. Click Install

### Manual Installation (Development)
```bash
# Clone the repository
git clone <repository-url>
cd noteplan-time-tracker

# Install dependencies
npm install

# Start development mode
npm run dev
```

## How It Works

### NotePlan Integration
The extension reads directly from your NotePlan directory:
- **Location**: `~/Library/Containers/co.noteplan.NotePlan3/Data/Library/Application Support/co.noteplan.NotePlan3/Notes`
- **Projects**: Files containing the `#project` tag
- **Tasks**: Lines starting with `* ` (bullet points)
- **Time Format**: Durations are logged as `(⏱️hh:mm:ss)` at the end of task lines
- **Cumulative Tracking**: Each new session adds to the existing tracked time

### Example
If you track 25 minutes on a task, the extension will append the time to the task line:

```text
* Complete project documentation (⏱️00:25:00)
```

If you track another 10 minutes on the same task, the time accumulates:

```text
* Complete project documentation (⏱️00:35:00)
```

## Development

### Available Scripts
```bash
npm run dev          # Start development mode with hot reload
npm run build        # Build the extension for production
npm run lint         # Run ESLint to check for issues
npm run fix-lint     # Auto-fix ESLint issues
npm run publish      # Publish to Raycast Store
```

### Project Structure
```
noteplan-time-tracker/
├── src/
│   ├── toggle-noteplan-timer.tsx   # Smart toggle command
│   ├── start-noteplan-timer.tsx    # Start timer command
│   ├── stop-noteplan-timer.tsx     # Stop timer command
│   ├── menu-bar-timer.tsx          # Menu bar display
│   └── utils.ts                     # Shared utilities
├── package.json
└── tsconfig.json
```

### Technical Details
- **Built with**: TypeScript, React, Raycast API
- **State Management**: Raycast LocalStorage API
- **Platform Support**: macOS and Windows
- **Update Interval**: Menu bar updates every second

## Limitations
- Only one timer can run at a time
- Requires NotePlan 3 to be installed
- Direct file system access required

## Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

## License
[Add your license here]

## Support
If you encounter any issues or have questions, please [open an issue](https://github.com/your-username/noteplan-time-tracker/issues).