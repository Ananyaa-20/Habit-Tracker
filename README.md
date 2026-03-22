🧠 Habit Tracker App – Code Summary

This is a React-based Habit Tracker application built using functional components, hooks, and a modular JSX structure. It allows users to create habits, track daily progress, and visualize consistency using a GitHub-style heatmap.

⚙️ Core Architecture
Uses React Hooks:
useState → manage habits, modal state, UI interactions
useEffect → persist data in localStorage
useCallback → optimize functions and prevent re-renders
Component-based structure:
App → main container & state manager
HabitCard → individual habit UI
Heatmap → visual daily tracking grid
Modal → add new habits
📅 Data & Logic
1. Calendar Grid System
Builds a 53-week (1-year) grid
Each cell represents a day with:
dateStr
isPast
isToday
inYear

👉 Enables GitHub-style activity tracking

2. Habit Tracking

Each habit contains:

name, emoji, color
completed → object storing completed dates

Users can:

Toggle daily completion
Add/delete habits
3. Analytics Functions
Streak Calculation → consecutive completed days
Longest Streak → max continuous progress
Completion % → total progress over time
📊 UI Features
🔥 Heatmap Visualization
Interactive grid like GitHub contributions
Click to mark/unmark days
Hover effects + animations
Color-coded intensity
📈 Stats Display

Each habit shows:

🔥 Current streak
🏆 Best streak
✅ Total completed
📊 Progress bar (%)
🎨 Customization
Multiple color palettes
Emoji selection for habits
Clean, modern UI with animations
💾 Persistence
Data stored in localStorage (ht_v5)
Automatically saved on every update
🧩 UX Flow
User opens app → sees habits or empty state
Adds habit via modal
Tracks daily progress via heatmap
Views streaks & analytics
Data persists across sessions
🚀 Key Highlights
GitHub-style heatmap tracking
Real-time UI updates
Smooth animations & micro-interactions
Scalable component architecture
Clean separation of logic and UI
