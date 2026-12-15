# THIEPN Studio

Open **Customize Portal → THIEPN Studio** or enter `> studio` in the Omnibox. The first selector chooses global defaults or one workspace. A workspace initially uses global defaults. Editing that workspace creates its own profile. **Use global** removes that override. The workspace selector previews appearance without changing the active workspace or moving any records.

**Preview** tucks away the editor. Select it again to return. **Save** commits the changes to the Hub in this browser. Escape, closing the editor or going back to Customize discards the Studio draft. **Undo** steps back through up to 30 changes in the open editor. **Redo** restores an undone edit until you make a new change. Both controls return to the edited workspace, section and device. **Reset section** resets the visible category. In Profiles, **Reset profile** clears only the selected appearance. Saved copies remain available.

## Arrange your homepage

- **Layout** has separate mobile and desktop settings. Choose a preset, drag rows or use the arrow buttons, and choose full width, collapsed or hidden for each widget. Mobile uses one column. Desktop supports up to three depending on available width. Modules disabled in Customize stay disabled.
- **Controls** sets launcher appearance, suggested apps, shortcut badges, default search provider, density and accessibility. The position lock disables launcher drag reordering. Boards and Collections manage named groups. Edit a website to change its name, badge or color. A custom badge color displays the chosen initials in place of its website favicon.
- **Personal** lets you set the greeting, title, picture, message, goal, clock, date, focus preset and start page. The startup workspace applies on a fresh visit to the root URL. Explicit routes and query links take priority. Changing profiles leaves running or partially completed timers alone.
- Scheduled light and dark modes use local device time. Daily backgrounds rotate among built-in options. Selected fonts load from the Hub, with system fallback for missing glyphs. Open a chosen font online once before using it offline.

## Data and sharing

Studio stores profiles in the existing Hub preferences under `studio`. Full Hub JSON backups include these preferences. The portable device-transfer format is unchanged. For appearance only, use **Profiles → Export profile**. The JSON file includes personal text, avatar and wallpaper. Review it before sharing. Local documents, account tokens, browsing history and saved website addresses aren't exported in this file.

Uploads accept PNG, JPEG or WebP up to 10 MiB. The browser resizes them and re-encodes them as JPEG. The original file stays on your device. Studio limits the serialized profile collection to 950,000 characters, and the browser's remaining storage quota also applies. Import previews a single validated profile and takes effect only after Save.

## Verification

Run the portal type check, tests and integrated production build. With the built site served on localhost, set `PORTAL_TEST_ORIGIN` to that server and run `node scripts/test-studio-browser.mjs`. Set `CHROMIUM_PATH` when using a system Chromium installation. The script uses an isolated browser context.
