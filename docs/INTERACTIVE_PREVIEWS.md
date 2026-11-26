# Interactive project previews

Project records can define `preview` with a launch label, public URL, optional iframe `src`, optional `localSrc`, and optional `isolated` sandbox mode. Category cards link to the canonical detail page's `#live-preview`. Frames load on explicit launch or a preview deep link, and are removed on close. Reload remounts the frame; fullscreen and an open-in-new-tab fallback are available.

Local sources are selected only when the portfolio itself runs on a loopback hostname:

| Project | Local preview | Public behavior |
| --- | --- | --- |
| Pocket Shuffle Chess | Existing server at `http://127.0.0.1:5173/bot` | Direct link to pocketshuffle.com; its current CSP/X-Frame-Options prohibit cross-origin embedding. |
| Bonkadoodle | Existing game repository's dev server at `http://127.0.0.1:5191/` | Published game at `https://bonkadoodle.jamesderaja.chatgpt.site`. |
| Kanji Calculator | Same-origin `/demos/kanji-calculator/index.html` | Same self-hosted snapshot. |

The calculator snapshot is an unmodified standalone HTML application pinned to the public repository commit recorded in `public/demos/kanji-calculator/source.json`. Its original custom domain currently has a certificate hostname mismatch. The approximately 23 MB application loads only when launched. It is sandboxed with scripts/downloads, without same-origin permission. Update the snapshot and provenance together when adopting a newer version.

Game frames allow scripts, same-origin app storage, forms, popups, and downloads. No public security headers were modified. The local servers must be running for local game previews. Native iOS/Android games retain store links and screenshots: a browser build is needed before they can be embedded.

Verified: calculator interaction (`2 + 3 = 5`), calculator reload/close, Bonkadoodle game rendering, and Pocket Shuffle app rendering. Public Bonkadoodle opens successfully in the browser; public iframe compatibility still depends on the host's embedding policy. All frames retain a direct fallback because cross-origin iframe failures cannot reliably be detected by the parent page.
