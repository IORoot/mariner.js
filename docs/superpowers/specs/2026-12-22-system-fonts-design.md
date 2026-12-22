# Installed fonts for labels

## Problem Statement

The label font menus list four fonts. Any installed font already works if its name is typed into the text, but nothing in the panel offers one.

## Solution

The label font menus can list the fonts installed on the machine. Nothing is bundled: the names come from the browser at run time, and no font file is added to the package or a diagram.

## User Stories

1. As a diagram author, I want the font menu to list my installed fonts, so that I can pick one without typing its name.
2. As a diagram author, I want the permission asked for only when I choose to load the list, so that opening the panel never prompts.
3. As a diagram author, I want the list to load by itself on a later visit once I have allowed it.
4. As an author in a browser that cannot list fonts, I want the menu to stay as it is, so that nothing looks broken.

## Implementation Decisions

- **Source of names.** The browser's `queryLocalFonts()`, found in Chromium. The families are kept in memory for the session, sorted, once each.
- **Menu.** Under the built-in fonts, an "Installed fonts" group lists them. Until they are loaded, the last entry is "Load installed fonts…", shown only where the browser can list fonts. Choosing it asks for permission, fills the menu, and puts back the font the label had.
- **Later visits.** If the browser says the permission is already granted, the list loads without a click.
- **Where.** The properties panel's label look for an object or a connection, and the Settings tab's "All labels".
- **Names.** Only a family the Source can write, as `text-font` accepts it (a letter first, then letters, digits, spaces, underscores and hyphens), is listed. Others stay available by typing, if the Source allows them.
- **Not bundled.** No font file, web font or font list is added to the package. A font shows only where it is installed, and falls back to sans-serif elsewhere.

## Testing Decisions

- The loading is tested with a stand-in `queryLocalFonts`: duplicates removed, sorted, and names the Source cannot write left out.
- The menu and the permission prompt are checked by hand in a Chromium browser.

## Out of Scope

- Web fonts loaded from an address, and font files kept with a diagram.
- Fonts for anything but labels.
