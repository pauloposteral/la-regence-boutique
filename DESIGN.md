---
version: alpha
colors:
  # Runtime values live in src/index.css. These are the ones shared with the cakes album (caferia.com.br/lr).
  paper: "#fcf6ec"
  ink: "#382016"
  rule: "#d9c9b3"
  bronze: "#845127"
  photo: "#ead9be"
typography:
  display:
    fontFamily: "Fraunces, serif"
  body:
    fontFamily: "DM Sans, sans-serif"
rounded:
  button: "9999px"
  card: "12px"
  input: "8px"
---

## Overview
La Regence (no accent, as printed on the packs) is a coffee boutique and roastery. Preserve its warm coffee/gold identity.
The runtime tokens in `src/index.css` and `tailwind.config.ts` are canonical; this document explains them.
The visual reference is the La Regence cakes album at caferia.com.br/lr: same paper, same ink, same type,
same light in the photos. The store and the album must look like two pages of one book.

## Colors
Paper background, dark brown text. The main button is espresso; gold marks what is chosen and nothing else
(the `gold` button variant exists only for dark surfaces). Use the existing `brown-deep`
token for cinematic surfaces. Video content owns the whole TV viewport; chrome is quiet.

## Typography
Fraunces, tight and at weight 480, for names, titles and prices; DM Sans for instructions and controls.
Use actual localized Portuguese copy rather than decorative marketing filler.

## Layout
`/video`: viewport-owned landscape canvas, no store header/footer/scroll. Preserve the
video's proportions with contain by default; optional cover is explicitly labelled as cropping.
`/video/enviar`: document scrolling, upload column plus compact programming rows; stack on phones. Each row shows a 16:9
poster, title, source, duration and status. Editing and media preview open on demand;
reuse shared Collapsible. Keep search, filters and pagination above the list.
The signature is the full-screen moving product image, not a decorative dashboard.

## Elevation & Depth
Use existing borders and restrained gold accents. Reserve dark surfaces for video previews.

## Shapes
Pill buttons, rounded-xl cards, rounded-lg fields. Reuse shared accessible confirmation dialogs.

## Components
Shared `SEOHead`, Sonner notifications, AlertDialog, Supabase client and admin role RPC.
Native select is intentional for the two framing modes, accepting platform-owned popups.
Use native file picker plus drag/drop. Upload limits, progress, cancellation and errors are visible.

## Do's and Don'ts
Keep the playlist independent from commerce. Never expose upload controls to non-admins.
Autoplay starts muted. Native fullscreen requires a user gesture in standard browsers;
the canvas fills the viewport immediately and offers a remote-friendly fullscreen button.
Honor reduced motion for chrome; the requested TV videos themselves continue playing.
Existing app-wide UX/lint debt is outside this feature's scope.

## Store
- **Album page** (`AlbumFrame`): the photo fills the top of the phone or the left half of the computer, edge to edge;
  the words stay on paper. Home, coffee, club, history, sign-in and guides use it.
- **Lines, not cards.** Lists are separated by hairlines (`FactList`, `RowLink`). A border around something means it can be chosen (`choiceRow`, `choicePill`).
- **One action per screen.** On the phone the coffee and the club bring their own bar (`ActionBar`) with price and button, in place of
  the store menu. Nothing floats over it.
- **One thing to say** (empty cart, payment result, missing page): `Notice`, with a pose of the Tião, a title and the way on.
- Touch targets have 44px or more, form text 16px, reading text 15px or more. Sentence case, no emoji, no slogans.
- Photos live in `public/images/loja` in the light of the cakes album, 4:5, up to five widths; the facts of the store in `src/lib/storeInfo.ts`.
- Text on gold is `brown-deep`; gold text on a light background is `gold-ink`. Fonts are served from `public/fonts`.
- The Tião (`public/tiao`) is the mascot. On the phone he is the middle button of the menu or sits in the action bar; on the computer, in the
  page margin. He does not appear at the checkout, sign-in, admin or TV. No countdown, no invented scarcity, no reviews that nobody wrote.
