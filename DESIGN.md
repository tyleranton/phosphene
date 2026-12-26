# Phosphene

The near-black canvas recedes. Warm text carries the work. A small amount of green or gold draws the eye to what matters now. The influence of early computer displays comes through in the rhythm of the type, the alignment of information and the economy of marks.

## Hierarchy and layout

Start with the content a person came for. A reader needs a clear title and an uninterrupted column. A status bar needs stable positions as values change. An application needs an obvious next action.

Group by proximity. Align headings, text and controls to a few shared edges. Give separate tasks more space than related items. Use a single thin rule when alignment and space alone leave a boundary unclear. Leave quiet areas open. Use a raised surface for a menu or hover state when its boundary needs emphasis.

Use square corners or a small radius consistent with the host. Prefer flat fills and crisp edges. Skip glow, glass, scanlines, decorative frames and artificial readouts. Artwork should express the product's identity or respond to a real action.

## Color

Choose a role before a swatch. These are defaults for new work. An established surface can assign the same palette differently.

- **Reading** — Use body or strong for sustained reading and secondary for metadata. Steel shades suit decorative separators. Even steel2 on black has only about 2.47:1 contrast. Check ash on each background before using it for text.
- **Attention** — Use gold sparingly for identity or a focus outline. Phosphor can mark a link, a heading or an active item. If two share a color, make their functions clear through form and placement. Cyan can distinguish a second link type.
- **Status** — Reserve warning and error for conditions requiring attention. Pair color with a clear message, symbol or position. Amber can highlight values in code. Keep red out of ordinary decoration.

## Type and language

The type and spacing tokens give a web starting point. Adapt them to the host's scale and available fonts. Prefer JetBrains Mono, then Roboto Mono or a native monospace. Let size, weight and space establish hierarchy before introducing color. Allow zoom and wrapping. Use generous leading for prose and compact rows for tools.

Use the product's own vocabulary. Prefer “All writing” for an archive and “Retry” for a failed action. Reserve uppercase for short labels where it helps scanning. Show real state and useful numbers. Let personal writing sound like its author.

## Components and states

| Pattern | Resting view | Interaction |
| --- | --- | --- |
| Inline link | Underline the words so links remain identifiable in prose | Change emphasis on hover. Show a clear keyboard outline around the target. |
| List row | Align the title and secondary metadata. Let metadata wrap below at narrow widths. | Keep the hit area stable. Mark selection persistently with a label, weight or marker even when focus moves. |
| Field | Keep the label visible when filled. Make the editable area discernible. | Give focus a visible edge. Retain input on error and place corrective text by the field. |
| Status | Keep the label and value together. Reserve room for typical value changes. | Identify a failure in words. Keep unrelated rows stationary. |

## Motion

Use brief feedback to connect an action to its result. A mark can change when a link receives focus. Keep the destination understandable with animation disabled. Respect reduced motion and avoid continuous decorative effects.

## Reviewed surfaces

The website gives prose a single deep background. In Obsidian the note, its tab and the breadcrumb bar form one continuous reading area. The surrounding sidebar and top bar share a slightly lighter color. Keep the ribbon, file list and vault selector together. A quiet active tab fill, solid link underlines and a brighter focus outline communicate state. Green links stay within the vault. Cyan and an external-link mark identify outside destinations.

Waybar uses a small, stable type scale. Keep ordinary readings legible at a glance, with brighter green for healthy states and amber, yellow and red for increasing urgency. Compare ordinary, empty and disconnected states on the actual wallpaper.

Choose exact roles in [the token files](tokens/). The [style guide](dist/index.html) shows how the approved mappings work together. In Ghostty, keep ANSI black dark for labels on bright fills. Use bright black for comments. Review terminal colors with the user’s opacity and wallpaper. GTK uses the same content and chrome hierarchy as Obsidian with native sans-serif text and icons. Thunar uses green labels on a dark selection. Volume Control uses muted green for active controls and brighter secondary labels for the scale. Check other applications individually.

Keep the login screen wide and unboxed, with left-aligned labels, a green focus outline, a status row and bracketed shortcuts. The lock screen uses a compact panel and gold focus. Use plain language for sign-in and recovery. Keep host-specific session choices and authentication in the native applications.
