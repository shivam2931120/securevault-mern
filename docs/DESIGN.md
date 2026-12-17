# Interface contract

Terminal CLI, dark only. Self-hosted JetBrains Mono throughout. Black #0a0a0a, primary green #33ff00, amber #ffb000 for warnings, red #ff3333 for errors, and #1f521f pane borders. Secondary text uses a lighter green for readable contrast. No radii or drop shadows. Uppercase headings, ASCII brand and navigation markers, inverted actions/focus, native block caret where supported, one blinking cursor, and faint noninteractive scanlines. Reduced-motion disables blinking. No typing delays or glitch effects.

The job remains finding, opening and editing credentials. Add entry is the primary action. Keep existing workflows and accessible names. Remove decorative prose and redundant footer/status copy; retain recovery, demo, clipboard and draft-loss notices. Target viewports: 360x800 and 1440x900. Panes stack on mobile, with long values wrapping.

States: progress and disabled submit while loading; distinct empty/no-match views; retained unlocked draft on failure/conflict; isolated unreadable items; success announcements; locked/authenticated layouts. Existing browser scenarios exercise these states. Refresh screenshots and evidence after the visual update.

Entry creation opens a native modal over the existing vault without route navigation. Keep the title and Save/Cancel footer visible while the form scrolls. Successful save closes and refreshes the list; Cancel, close and Escape discard the draft and restore focus. Failed saves retain the draft. Lock unmounts the dialog and clears its state.

Pending saves and recovery disable native fieldsets around entry/generator controls; no extra permanent copy is added. Lock moves focus directly to the unlock password input and shows the draft-discard explanation in both local and peer tabs.
