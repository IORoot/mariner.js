# Responsive playground

## Problem Statement

The playground keeps its sidebar beside the diagram at every screen width. On phones, neither pane has enough room; on tablets and smaller laptops, controls consume too much space. Dialogs and diagram overlays can become cramped, mobile browser controls affect available height, and Library dragging competes with touch scrolling.

Users need to create, edit, view, import, export and share diagrams on smaller screens without losing Source or View state.

## Solution

Keep the existing desktop arrangement and visual language. Where two usable panes no longer fit, show one full-width pane at a time with a persistent Diagram / Edit switch. Open narrow screens in Diagram mode. Edit mode exposes the existing sidebar tabs and retains the selected tab.

Keep Renderer and view controls accessible in Diagram mode, alongside Edit, Export and Share. Tablets and smaller laptops retain the resizable split view whenever both panes fit.

Use Utopia's fluid responsive design approach for spacing and headings: define small-screen and large-screen scales and interpolate with native CSS. Structural layout changes still use a deliberate threshold; fluid scaling must not shrink text or touch controls into unusability.

## User Stories

1. As a phone user, I want the diagram to fill the available width, so that I can inspect it without a squeezed canvas.
2. As a phone user, I want diagrams to open in Diagram mode, so that I see the result first.
3. As a diagram author, I want a persistent Diagram / Edit switch, so that editing is one tap away.
4. As a diagram author, I want full-width Source editing on phones, so that editing remains practical.
5. As a diagram author, I want switching panes to preserve Source and unsaved edits, so that layout changes cannot lose my work.
6. As a diagram author, I want switching panes to preserve my selected editor tab, so that I can return to the same task.
7. As a diagram viewer, I want pane switching to preserve Camera and other View state, so that I do not lose my place.
8. As a phone user, I want Renderer and view controls available in Diagram mode, so that I can change the presentation without opening the editor.
9. As a phone user, I want Export and Share available in Diagram mode, so that viewing and distributing a diagram remain convenient.
10. As a tablet user, I want a resizable split view when there is enough room, so that I can edit and inspect together.
11. As a smaller-laptop user, I want both panes to retain usable widths, so that the sidebar does not crowd out the diagram.
12. As a desktop user, I want my existing sidebar preference preserved, so that using a phone-sized window does not change my desktop setup.
13. As a user rotating or resizing a screen, I want layout transitions to retain Source and View state, so that I can continue working.
14. As a touch user, I want controls with at least 44px touch targets, so that I can activate them reliably.
15. As a Library user, I want scrolling to work when a gesture starts on a tile, so that browsing does not accidentally drag a Node.
16. As a Library user, I want existing tap-to-add behaviour preserved, so that adding Nodes does not require dragging.
17. As a user opening a diagram, I want pictured, named template and Saved diagram tiles to remain readable and load on click, so that selection stays familiar.
18. As a phone user, I want the welcome dialog to fit without overlapping introductory content, so that I can choose or start a diagram.
19. As a phone user, I want Export and Share dialogs to fit the screen with reachable controls, so that I can complete those tasks.
20. As a user selecting a Node or Link, I want diagram overlays to stay within the available canvas, so that their controls are not clipped.
21. As a user on a short landscape screen, I want panels and dialogs to scroll internally, so that controls remain reachable.
22. As a mobile-browser user, I want the layout to respect dynamic viewport height and safe areas, so that browser chrome does not obscure controls.
23. As a keyboard or assistive-technology user, I want pane switching to expose the active pane and manage focus sensibly, so that hidden controls do not remain in the navigation path.
24. As a user at an intermediate width, I want spacing and headings to scale smoothly while editor text stays readable, so that the interface feels consistent rather than abruptly shrinking.

## Implementation Decisions

- Limit the feature to the interactive playground, including its welcome, Export and Share dialogs and diagram overlays. Documentation and marketing pages are unchanged.
- Preserve the current visual language, tab interactions and pictured tile pattern. Do not redesign the large-screen application.
- Introduce a narrow-screen Diagram / Edit layout with a persistent switch, not two vertically stacked cramped panes.
- Show one pane at a time below 48rem wide, and also below 64rem wide when the screen is under 32rem high: a phone on its side is wide enough for both panes but too short. There, the controls share one row. Device names are not the criterion.
- Retain the resizable split view above the threshold; ensure saved sidebar widths remain usable after resizing.
- Default narrow-screen entry to Diagram mode without overwriting the saved desktop sidebar-collapse preference. Narrow-screen pane state and desktop sidebar preference are separate concerns.
- Switching panes or crossing the threshold must not recreate the editor or Renderer, replace Source, reset View state, or discard the selected tab. Accommodate canvas resizing through the existing rendering lifecycle.
- Keep Renderer selection, view controls, Edit, Export and Share accessible in Diagram mode. Keep the existing full editing functionality available in Edit mode.
- Use native CSS custom properties and clamp() for a bounded Utopia-style space and heading scale. Add no dependency. Keep editor text readable and touch controls at least 44px.
- Use dynamic viewport sizing and safe-area accommodation. Panels and dialogs must retain reachable controls on short screens and with reduced available height.
- Adapt welcome introductory content and tile grids to narrow widths without overlap. Preserve pictured, named tiles that load on click.
- Bound properties and other diagram overlays to the available canvas, including short screens and simultaneous overlays.
- Allow touch scrolling in the Library without requiring drag; preserve tap-to-add and desktop dragging. Do not change canvas gesture semantics unless necessary to retain existing behaviour.
- Keep hidden panes out of keyboard navigation and accessibility exposure; label the persistent switch and handle focus when switching.
- Add a user-visible Unreleased changelog entry with implementation.
- Do not change the Source language, Map contracts, Saved diagram schema, or public Renderer APIs merely to implement layout.

## Testing Decisions

- The user approved the verification seam during the design interview: observe the running playground through its existing UI, checking reachable controls, pane switching, Source preservation, View state preservation and horizontal overflow.
- Use existing developer browser-driving facilities for layout and simulated interaction checks, not a new screenshot/browser test suite. Inspect rendered screenshots at representative phone portrait and landscape, tablet, small-laptop and desktop sizes, and around the layout threshold.
- Verify that narrow-screen entry starts in Diagram mode; Edit is one tap away; switching retains Source, unsaved edits, selected tab and Camera. Verify resizing across the threshold does not overwrite the saved desktop sidebar preference.
- Verify Renderer/view controls and Export/Share remain reachable in Diagram mode; all editing tabs remain usable in Edit mode.
- Inspect welcome, Export and Share dialogs, properties and metrics overlays, Library scrolling, short-height layouts and horizontal overflow. Confirm controls meet the touch-target requirement without shrinking readable editor text.
- Prefer existing public-behaviour tests. If genuinely tricky state logic needs automated coverage, extend an existing targeted test through observable behaviour rather than adding tests of private implementation details. Keep tests few and fast.
- Run relevant tests, typecheck, lint and build. Use the existing renderer smoke check if implementation touches a Renderer or shader.
- Browser simulation verifies layout and simulated interactions, not real-device virtual-keyboard or gesture behaviour. Those require a manual phone/tablet check; report this limitation rather than claiming device verification.

## Out of Scope

- Documentation or marketing-page responsive redesign.
- A new desktop design, visual theme, UI framework or responsive-design dependency.
- A view-only mobile experience: full editing is explicitly in scope.
- Stacked mobile panes, new catalogue patterns, or mandatory drag-to-add interactions.
- Renderer/model redesign, Source-language changes, storage-schema changes, and unrelated refactoring.
- A new screenshot/browser regression-test suite.
- Claims of real-device keyboard or gesture verification based solely on headless-browser checks.

## Further Notes

- Design reference: https://utopia.fyi/. Its fluid type and spacing approach supplements, rather than replaces, structural layout decisions.
- The current playground has no narrow-screen main-layout breakpoint. Existing wrapping controls and intrinsic grids are useful starting points, not a complete mobile layout.
- The scope and verification approach were accepted in the interview. This spec records that agreement; implementation is a separate step.
