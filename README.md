# Phosphene

A local design system for warm, dark, monospace interfaces. Open [the style guide](dist/index.html) in a browser. It works offline. The [design guide](DESIGN.md) explains the visual decisions.

## Work locally

From the project root, run `nix develop`. The shell provides Node 24 and adds `bin/` to PATH. There are no npm dependencies to install. With Node 22 or later already available, use `./bin/phosphene` directly.

| Command | Effect |
| --- | --- |
| `phosphene build` | Validate the sources and regenerate the files in `dist/`. |
| `phosphene check` | Recompute the expected output in memory and fail on invalid tokens, failed contrast checks or stale files. |
| `phosphene preview` | Build and open the local style guide. Add `--no-open` to print its URL without launching a browser. |
| `npm test` | Run the regression tests and check generated output. |

These commands operate within this project. They do not install themes, edit consumer checkouts, reload apps or activate Home Manager.

## Change a decision once

1. Start with the narrowest relevant token. For example, change `obsidian.note` in [the Obsidian mapping](tokens/surfaces/obsidian.tokens.json) to another color reference. The active tab and breadcrumbs follow automatically. The website stays independent.
2. Run `phosphene preview`. Inspect the affected example, adjacent colors and interaction states. The examples use sample content and approximate native layouts.
3. Run `npm test` and review the source and generated changes together. Keep `dist/` with its sources so a consumer can use the output without a build tool.
4. Adopt the changed variables in the intended application as a separate change. Review its native rendering before promoting a draft.

## Sources and outputs

- [Palette](tokens/palette.tokens.json) defines the swatches. [Semantic roles](tokens/semantic.tokens.json) assign meaning. [Type](tokens/typography.tokens.json) and [spacing](tokens/spacing.tokens.json) provide shared defaults. [Surface mappings](tokens/surfaces/) record local roles.
- [Components](components/) provides opt-in web styles. Load `dist/phosphene.css` and put `class="ph"` on a container. The file includes the shared variables. Add a surface stylesheet when using application roles.
- [Adapters](adapters/) emit CSS custom properties for the website and Obsidian, GTK color definitions for Waybar, installable Obsidian and Waybar styles, a Ghostty theme, and GTK overrides with a Base16 palette. [The preview](preview/index.html) uses the generated values.
- [Contrast results](dist/contrast.json) contain raw ratios for selected pairs. The checks use 4.5 for regular text and 3 for focus outlines. Waybar checks include the brightest wallpaper behind its translucent background and the critical-state tint. See [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).

| Target | Output | Scope |
| --- | --- | --- |
| Website | `website.css` | Browser variables and matching values in `website.json`. |
| Obsidian | `obsidian/` | Native package plus separate web variables in `obsidian.css`. |
| Waybar | `waybar.css` | GTK definitions plus the complete stylesheet and Pango colors under `waybar/`. |
| Ghostty | `ghostty/Phosphene` | Native theme with 16 ANSI slots, cursor, selection and minimum contrast. |
| GTK | `gtk/` | Base16 colors and separate GTK 3 and GTK 4 overrides for a dark theme. |
| Session | `session/` | gtklock stylesheet and a Qt 6 SDDM theme. |

## Consumers

Create an ignored `phosphene.local.json` with only the targets you use. Website and Waybar take an absolute checkout root and two relative output paths. If upgrading from a directory-only setting, keep the same root and specify the existing filenames.

```json
{
  "website": { "root": "/path/to/site", "css": "assets/phosphene.css", "json": "data/phosphene.json" },
  "session": { "root": "/path/to/checkout", "directory": "themes/session" },
  "gtk": { "root": "/path/to/checkout", "directory": "themes/gtk" },
  "ghostty": "/path/to/ghostty",
  "obsidian": "/path/to/vault",
  "waybar": { "root": "/path/to/bar", "css": "style.css", "json": "colors.json" }
}
```

Run `phosphene diff <target>` before and after each update. Use `phosphene sync session`, `phosphene sync gtk`, `phosphene sync website`, `phosphene sync waybar`, `phosphene install ghostty` or `phosphene install obsidian`. Obsidian installs into `.obsidian/themes/Phosphene/` inside the vault.

Every update verifies the generated build first. The command adopts matching files without rewriting them, backs up changed files under `.local/<target>/backup-*` and replaces each file atomically. It refuses unfamiliar edits based on hashes from the last update. Reconcile those edits with the sources before retrying. After an interruption, compare again and restore the original files from the printed backup if needed. Keep generated outputs with each consumer checkout. Building or deploying a consumer requires no access to this project.

### Website

Load the stylesheet in the browser and use the JSON for build-time colors. Keep logos, artwork colors and content in the website project. Restart the development server and compare representative pages and social cards at desktop and mobile widths.

### Waybar

The [GTK template](integrations/waybar/style.css.tmpl) supplies styling. The JSON supplies Pango colors. Keep module settings, thresholds and commands in the consumer. Compare the rendered configuration and stylesheet before reloading, then check the running bar.

### Session

The [session tokens](tokens/surfaces/session.tokens.json) drive both [native screens](integrations/session/). Run `phosphene sync session` to copy the files into a checkout. This does not lock the desktop or restart a service.

- Point gtklock at `gtklock.css`. Use `%H:%M` and `%A, %-d %B` for the time and date.
- Package the complete `sddm/` directory as the `phosphene` theme. Make JetBrains Mono available to the greeter. F10 shuts down and F11 restarts the computer.
- Test the greeter with `sddm-greeter-qt6 --test-mode --theme "$PWD/dist/session/sddm"` on a private display. Check focus traversal and the session menu without submitting credentials. Preview gtklock only in a separate nested Wayland session with its own socket. Opening it on the primary display locks the session.

### GTK

The [GTK mapping](tokens/surfaces/gtk.tokens.json) and [templates](integrations/gtk/) generate three files. Set an absolute checkout root and a relative output directory. Run `phosphene sync gtk` to update the checkout. Sync does not activate a desktop configuration.

- `base16.json` supplies the 16 unprefixed hex values for Stylix. The consumer supplies metadata and controls fonts, icons and theme selection. Review any other applications sharing that palette.
- Append `gtk3.css` and `gtk4.css` separately to the matching toolkits’ base stylesheets. A shared CSS field would send GTK 4 custom properties to GTK 3.
- Verify the final generated files and reopen Thunar and Volume Control. Check selected filenames, sidebar contrast, the active tab, slider tracks and scale labels. The reviewed setup uses adw-gtk3-dark. Other GTK themes and applications may override these roles.

### Ghostty

Point `ghostty` at the directory containing your Ghostty config. Run `phosphene install ghostty` to install only `themes/Phosphene`. If an existing theme differs on first install, back it up outside that path first. Select `theme = Phosphene` in your config and remove any overrides for settings you want the theme to control. Opacity, keybindings and cursor behavior stay local.

The [terminal tokens](tokens/surfaces/terminal.tokens.json) define the palette and minimum contrast. Run `ghostty +validate-config` and inspect `ghostty +show-config --changes-only=false` for overrides. Reload Ghostty and review comments, a selection, the cursor and ANSI black on a bright label. The guide checks opaque colors. Transparency and application-specified colors can change rendered contrast.

### Obsidian

The [surface tokens](tokens/surfaces/obsidian.tokens.json) and [native templates](integrations/obsidian/) own the theme. The generated package in `dist/obsidian/` contains the complete theme and manifest. Select Phosphene in Appearance if needed. Inspect Live Preview and Reading view, links, callouts and heading scale. Verify the note, tab and breadcrumbs match each other in both window focus states.

The adapter expands `{{palette.bone}}` to a value and `{{ref obsidian.note}}` to its native CSS variable when available. The `em` filter sizes headings relative to the editor font. Callouts use complete CSS colors so Obsidian can tint the background and color the title and icon.

## Token format

The generator implements a small subset of [DTCG 2025.10](https://www.designtokens.org/tr/2025.10/format/) including inherited types, dot-path aliases, opaque sRGB colors, dimensions in px or rem, font families, numeric font weights and numbers. Names use ASCII letters, digits, hyphens or underscores and start with a letter. Use globally unique paths. The optional hex fallback must agree with the rounded sRGB components. Application opacity is a separate numeric token. The checker validates this subset and selected design relationships. It is not a general DTCG conformance suite.

The guide uses the local JetBrains Mono installation when available. Font fallbacks can change wrapping. The approved application mappings are the reference for new exports. An older installed theme can help identify supported settings, but its visual choices require review.

## License

Phosphene is available under the [MIT License](LICENSE). The author's personal logos, wordmarks and wallpapers remain reserved, including artwork in earlier revisions.
