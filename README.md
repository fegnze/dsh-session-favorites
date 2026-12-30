# Session favorites

[中文](docs/zh.md)

[Download the prebuilt bundle](https://github.com/fegnze/dsh-session-favorites/releases/download/v1.13.2/dsh-session-favorites-1.13.2.tgz), extract it and select the `package` directory. Supports DSH `^0.3.0-rc.5 || ^0.4.0-rc.1`.

Build from source: From this directory, run `npm run build` and `npm test`. The build generates the ignored `client.js` file used by DSH.

Use **⋯ → Open in new sessions** to opt out. By default, this tab opens once per blank session, including existing blank drafts. Closing it prevents automatic reopening for that session.

Click the starred folder icon in the chat header to reveal this tab. Click the blue active icon again to collapse the sidebar without closing tabs. Blank sessions hide the header tools.

Install the built local bundle in DSH Plugins only if you are not already using the existing DSH-created edition; do not enable both copies. This repository copy does not replace an existing installation. Click **Session favorites** below **New session** in the left sidebar to open the right panel. From a page such as Plugins, the shortcut returns to the existing conversation first. You can also choose **+ → Session favorites** in the right sidebar. Favorites appear first. **All sessions** shows unarchived sessions; use **Archived** to browse archived sessions. An archived favorite remains in **Favorites**. **Recent sessions** lists unarchived sessions in the order you last viewed them, most recent first, starting when this version is enabled. Only session IDs in visit order are stored on this client. All four views share the workspace chips at the top and support keyword search. Select the same workspace again to return to All workspaces. Select **Workspaces** to collapse the chips without changing the filter. Select a title to open the conversation. Right-click a session or use the ellipsis next to its star for DSH’s native session menu. Actions depend on permissions and session state. The marks next to the titles show DSH’s native running and unread-result states. The workspace subtitle includes the worktree directory name when DSH identifies an associated worktree. Use the star in a row or next to the conversation title to change Favorites.

The current conversation stays at the bottom of the favorites panel, outside the filtered list. Its menu and star act on that conversation. Use the crosshair to reveal a session in the left sidebar without opening it. If a sidebar search or view filter blocks the row, close the search or adjust the view first. Archived sessions are not restored automatically.

On supported DSH desktop layouts, select the left sidebar workspace heading to collapse or restore the list. Search temporarily reveals the list; the local folding preference is separate from each project’s expansion state.

The list uses DSH primary sessions. Archived sessions must be restored in DSH before opening. In the unfiltered Favorites view, drag a row by its handle, or focus the handle and press Up or Down. Only IDs and their order are saved in this client's local storage; clearing site data removes favorites. There is no cross-device sync.

Right-click a nonblank row or use its More menu to assign or clear a local color. Use the palette next to Search to combine a color (or Uncolored) with workspace and text filters. Manage colors edits six shared names and swatches, lists linked sessions and removes individual marks. The current card ignores filters. Color filtering disables manual sorting. Marks and color settings stay on this device.
