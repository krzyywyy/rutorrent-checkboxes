# ruTorrent Checkboxes

A browser extension for the ruTorrent web interface on Whatbox. It adds a checkbox to each torrent and a compact menu for working with a selection.

## Install in Opera GX

1. Download the ZIP from [Releases](https://github.com/krzyywyy/rutorrent-checkboxes/releases/latest).
2. Extract it and open `opera://extensions` in Opera GX.
3. Turn on **Developer mode**, choose **Load unpacked**, and select the extracted folder containing `manifest.json`.
4. Open or refresh your ruTorrent tab.

To install from this repository, select the `extension` folder in step 3. See [Opera's guide to loading unpacked extensions](https://help.opera.com/en/extensions/testing/).

## Select torrents and run actions

- Click a checkbox to add or remove a torrent from the selection. Hold **Shift** while clicking to apply the change across a range.
- Use the header checkbox to select all torrents in the current filtered view, including rows below the fold. Click it again when it is checked to clear the selection.
- Right-click a checked row to open the menu for the whole selection. Right-clicking an unchecked row selects that torrent by itself. The **⋯** button beside the header checkbox also opens the menu. From a focused row checkbox, use the context menu key or **Shift+F10**.
- The menu includes **Start or resume**, **Pause**, **Stop**, **Force recheck**, and **Properties**. **Remove from list (keep files)** asks for confirmation before removing the torrent entries. **Full ruTorrent menu** opens the built-in options, including entries added by ruTorrent plugins.

## Compatibility and site access

The extension uses Manifest V3 and was tested with the table and command code from [ruTorrent 5.3.12](https://github.com/Novik/ruTorrent/tree/v5.3.12). It runs on HTTPS Whatbox WebUI paths under `whatbox.ca` and managed links under `box.ca`. It waits for the ruTorrent torrent table before adding controls. If the checkboxes are missing, check that the extension is enabled for the site, then refresh the page.

The checkboxes share ruTorrent's native selection. The menu routes commands through the existing WebUI session and honors which commands ruTorrent makes available. The extension adds no analytics, credential prompts, or external network requests.

## Source

- `extension/manifest.json` declares where the content script runs.
- `extension/overlay.js` adds the selection controls and calls the existing ruTorrent commands.
- `extension/overlay.css` styles the checkboxes and menu.

The project is independent of ruTorrent and Whatbox.
