# Session favorites

[中文](docs/zh.md)

Private workspace bundle. From this directory, run `npm run build` and `npm test`. The build generates the ignored `client.js` file used by DSH.

Install the built local bundle in DSH Plugins only if you are not already using the existing DSH-created edition; do not enable both copies. This repository copy does not replace an existing installation. Click **Session favorites** below **New session** in the left sidebar to open the right panel. From a page such as Plugins, the shortcut returns to the existing conversation first. You can also choose **+ → Session favorites** in the right sidebar. Favorites appear first. **All sessions** shows unarchived sessions; use **Archived** to browse archived sessions. An archived favorite remains in **Favorites**. All three views share the workspace chips at the top and support keyword search. Select the same workspace again to return to All workspaces. Select **Workspaces** to collapse the chips without changing the filter. Select a title to open the conversation. The marks next to the titles show DSH’s native running and unread-result states. The workspace subtitle includes the worktree directory name when DSH identifies an associated worktree. Use the star in a row or next to the conversation title to change Favorites.

The list uses DSH primary sessions. Archived sessions must be restored in DSH before opening. In the unfiltered Favorites view, drag a row by its handle, or focus the handle and press Up or Down. Only IDs and their order are saved in this client's local storage; clearing site data removes favorites. There is no cross-device sync.
