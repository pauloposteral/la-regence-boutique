---
version: alpha
colors:
  # Runtime values live in src/index.css. Everything comes from the crest and from the LR Caramelo pack, since December 2026.
  plum: "#312038"
  marigold: "#ef9d12"
  cherry: "#921c24"
  leaf: "#1b473b"
  label: "#ead299"
  paper: "#f7ecd3"
typography:
  display:
    fontFamily: "La Regence Cartaz, sans-serif"
  body:
    fontFamily: "Outfit, sans-serif"
rounded:
  button: "9999px"
  card: "12px"
  input: "8px"
---

## Overview
La Regence (no accent, as printed on the packs) is a coffee boutique and roastery. Preserve its warm coffee/gold identity.
The runtime tokens in `src/index.css` and `tailwind.config.ts` are canonical; this document explains them.
The base is the store Paulo approved, built on the model of the Insider store: header with the logo in the middle,
a film on the opening, a moving strip, the coffees right below. Evolve it; do not replace it. A change in how the
store looks ships only after Paulo sees the before and after and says yes.

## Colors
Light background, dark aubergine-brown text. **There is one gold**, the marigold of the crest and of the print: `gold` and `marigold` are the same
colour, and the main button is that gold with `brown-deep` text. Never put a second, duller gold beside it. Plum is the body of the pack and the frame of
the store: header, bottom bar, phone menu, action bar and foot. `brown-deep` is a plum-black and is the cinema: the opening. Video content owns
the whole TV viewport; chrome is quiet.

The colours come from the LR Caramelo pack: the aubergine of the bag (`plum`), the orange of the print (`marigold`), the coffee cherry
(`cherry`, pulled towards wine so it sits beside the plum), its leaf (`leaf`), the paper of the label (`label`) and that paper lightened (`paper`), for a large
quiet ground. `src/lib/tones.ts` says which text goes on
each one. A subject keeps its colour in every page: coffees marigold, club cherry, guides and contact leaf, returns cherry, tracking and legal
pages plum, the foot of the store plum. On marigold the text is `plum`, never white. Gold stays for the button that finishes something.

## Typography
La Regence Cartaz is the store's own letter: Anton (OFL, renamed), the poster letter Paulo approved on the digital menu of the café, with every
corner softened like silk-screen ink and lower accents, so two lines of capitals can sit close. It carries titles, names and prices; Outfit does everything else.
The file is made by `scripts/fonts/la_regence_cartaz.py`. The old `la-regence-display.woff2` stays on the server only for e-mails already sent.

**Seven sizes and no others**, as classes in `src/index.css`: `type-hero`, `type-page` and `type-section` in capitals; `type-article`, `type-sub`,
`type-name` and `type-price` in lower case. Capitals are for few words. A name with a unit ("250 g"), a question and a long title stay in lower case, and under a
lower-case title the sections are `type-sub`. The poster letter is never bold, never italic, never tracked and never below 20px. The second line of a title may go in gold.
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
- **One screen** (Paulo, 25/12/2026: every screen without scrolling): on the phone no page of the store scrolls down. `Layout` puts `one-screen` on the
  page: header, content and bottom bar fill `100dvh`, and the foot of the store is in the menu, with the legal name, the CNPJ and the address. Measured at
  375×667, 390×664, 390×844 and 440×772; at 320×568 a panel scrolls inside itself, never cut.
- **Deck** (`components/layout/Deck`): several subjects in that one screen, side by side, moved by the thumb or by their names, each with its own address
  (`#clube`). On the computer the same panels are all in view, in the place each page gives them; `everywhere` keeps one at a time beside a photo.
- **Pages** (`components/layout/Pages`): a long text turns in pages, like a book, on the phone. On the computer it is one column.
- **Home** (`HomePanels`): a deck of five, store, club, house, brewing and Tião; on the computer the film opens the page and the four panels come below it.
- **The photo is the button** (Paulo, 25/12/2026: no calls to action, little scroll). What leads somewhere is a photo or an icon with its name
  and price. Gold buttons are left for what finishes something: add to the cart, subscribe, pay, sign in, send.
- **Whole packs** (Paulo, 25/12/2026: photos never cut): a pack always shows whole, cut out, on the colour where it stands out (`PackPhoto`, `src/lib/packArt.ts`):
  Caramelo on leaf, Mel on marigold, the club on cherry. Never `object-cover` on a pack.
- **People** (`PersonPhoto`): made by AI, for warmth: brewing, tasting, opening the box. Never beside a name, a quote or a review, as if they were customers.
- **Purchase** (`src/components/quickbuy`): one window for everything, over any page, in three parts: the coffee, the delivery (address, then who receives), the
  payment. Pix (code and copy) and card are paid inside it; see `docs/compra-rapida.md`. `/checkout` and the cart open the same window. It lives in the address (`?comprar=lr-caramelo-250g&moagem=media&pacotes=3`), so the back button walks through it and the
  same link opens it from a story or a message. The payment step has two buttons, Pix and card, each with its final price; the wallet is named only
  where the device has it.
- **Cart** (`CartDrawer`): takes out by itself what is no longer on sale and says so, and gives one advice at a time (`src/lib/cartAdvice.ts`): the pack that frees the
  shipping, or the other coffee.
- **Address** (`src/components/address`): the CEP brings the street, a pasted address fills everything, and "Não sei meu CEP" finds it by the street or by
  the position of the phone. The checkout, the quick purchase and the club use the same one. The CPF is never written on the device.
- **Logo** (`public/images/logo`): the official art, as the owner uses it: `la-regence-original-240.webp` and `-480.webp`, in the header and while the store loads. Never a
  redrawing (Paulo, 25/12/2026).
- **Icon and share pictures** (`scripts/share`): the icon is the cup in the gold ring, cut from the official crest (`icons.py`). Every page has its own
  1200×630 picture with the poster letter, the colour of the pack, the whole pack and the original logo (`cards.py`), plus a square of each product for
  Google. A new picture gets a new number in its name (`-v2`), and an icon a new `?v=`, because WhatsApp, Google and Gmail keep the old one.
- **Price** (`Price`): the number in the display letter with a small raised "R$". Prices inside a sentence stay in the body letter.
- **Header** (`Header`): plum, one line, with the crest in the middle hanging over the page. The place where you are has a gold line under it.
- **Bottom bar** (`BottomNav`): Cafés, Clube, Tião, Carrinho, Conta. The crest leads home, so home has no button. The chosen one has a gold tab and its
  detail in gold.
- **Menus**: on the computer, resting on "Cafés" brings the coffees and the club; on the phone the menu (`StoreMenu`) is one plum screen: the four places in
  poster letters, what is on sale, the help, and the two ways out (order at the café, WhatsApp).
- **Navigation icons** (`NavIcon`): solid shapes in two tones, drawn for the plum ground. Nothing else uses them.
- **Icons** (`StoreIcon`): one library, espresso brown and copper, shared with the order site; origin in `public/images/icones/biblioteca.json`.
  Only on light surfaces. Line icons stay for controls: menu, close, arrows, plus and minus.
- **Film** (`HeroFilm`): the first frame is a photo; the film comes after the crest and the packs, and never on data saving, 2G or reduced motion.
  It always has a pause button. It shows the roaster of the house, with its own plate, always whole: the film hangs from the top. Nothing is written over it (Paulo, 26/12/2026): no title and no
  sentence, only the three tiles; the title of the page is there for screen readers and search. On the computer the tiles keep to the left, so
  the machine and the beans are never covered.
- **Short answers** (`PanelPhoto`): a panel never ends in an empty half. A photo of the subject takes the room that is left, only when it fits, and makes way when an answer opens.
- **Motion** (`src/styles/motion.css`, `src/components/motion`, `src/lib/flight.ts`): it comes from the coffee, not from a library, and it answers a touch or
  shows where something went. The pieces:
  - `LivePack`: a pack stands up when its photo arrives, breathes, catches light on the foil and leans to the mouse.
  - `flight`: the pack that was touched flies to the purchase window, and from there to the line in the cart.
  - `PackStage` (`src/components/stage`, `src/lib/stage`, Three.js): on the page of the coffee and in the purchase window the pack stands in three dimensions, painted at Higgsfield over its own photos (Paulo, 26/12/2026: everything in 3D is painted there). It turns all the way around under the finger, and what is chosen happens there: each pack falls on the stage, and the beans burst into the grind. Rules:
    - The photo stays under it. It loads first, and it is what remains with less motion, data saving, little memory, a slow drawing or an error.
    - `scripts/stage/packs.py` flattens the photos, Higgsfield repaints them, and `scripts/stage/paint.py` lays each painting over the real pack: the logo and the lettering stay where they are on it, and what the painting invented goes out.
    - The backs were never photographed: they are plain foil in the colors of the pack, with nothing written. The handwritten lines on the side of LR Mel are only a drawing of the real ones. Real photos replace both.
    - The beans (four of them, turned at random) and the heap of each grind are painted too, and their light is even: the light of the stage is the one that moves. `scripts/stage/cafe.py` makes these pictures and the ones below.
    - The pack stands in a corner of the café in the color of its label (`StageSet`), with what it tastes of at its side. The same corner, painted, is what shines on the foil (`light.ts`), and a relief of each pack says where the foil folds, where it is matte and where there is gold (`*-relevo-v3.webp`).
    - In the purchase window the coffee leaves the picture (Paulo, 26/12/2026): the pack is taller than its panel and beans roll over the paper under it. Beans never stop over a word or a button: `[data-air]` is where they may go, `[data-keep]` is where they may not (`farSeats`).
    - Three.js comes only after the page, in its own file, and only when the stage is on the screen. It stops drawing when nothing moves.
    - One stage at a time on a screen. The other places keep `LivePack`.
  - `ClubBoxStage` (`src/lib/stage/box.ts`): on the page of the club the box lands closed, opens, and receives the packs of the plan. It shares the engine with `PackStage` (`stage.ts`, `coffee.ts`, `useStage.ts`) and the same rules. What is only of the box:
    - Plan: a pack falls in or leaves. Coffee: the packs jump, turn and come back as the other one. Surprise: they change twice and rest. Grind: the coffee beside the box.
    - The box is plain kraft, as in the photos. The real one was not photographed yet, and a print here would be a promise.
    - The bag of LR Mel appears without its weight (`mel-clube.webp`): the photographed one says 500 g and the club sends 250 g. A photo of the real pack of the club replaces it.
    - A coffee without art in 3D keeps the photo of the box; it never shows another coffee.
    - On the computer the box is beside the three choices, and the couple with the box beside the other panels.
  - `TableButton` (`src/lib/tablePack.ts`): on the page of the coffee, the phone shows the same pack over the customer's own table, by the camera. The phone itself opens it (Quick Look, Scene Viewer), so the store carries no extra library. Rules:
    - The button only appears where the camera really opens: not on the computer, not in the browser inside Instagram, not on an Android that does not measure the room, not for a coffee without a model.
    - If nothing opens on Android, the page stays where it was and says so.
    - `scripts/stage/ar/export.py` writes the models from the shapes and the paintings of the stage. Changed one of them? Run it again.
    - The size cannot be changed by the customer. The heights in `TABLE_PACKS` are estimated, so the store does not say "real size" until Paulo measures the packs.
  - `useTurnedStep`: inside the purchase window the next step is pulled over the one before, and the pack flies to the side of the title. Back, the other way.
  - `BeanFall`: a handful of beans falls once over the film; touching the film drops more, and they bounce on the tiles (`data-ledge`).
  - `PageTurner`: the new page is pulled over the old one with the stamped edge of the label. The bars stay still.
    Beans ride that edge and fall over the new page (`beanWave.ts`), the sun of the window passes over it with the shadow of a coffee branch, the title is printed and the things stand up one after the other
    (`.arrives`, `.arrives-title`, `.arrives-thing`). Only when the page changes: the first one a customer opens is simply there, and nothing waits for a movement to be touched.
    The page changes only when the next one is ready, also where nothing turns; Cafés, the club and the coffee come down ahead, never on data saving.
  Small ones: prices roll (`RollingText`), the gold line of the deck follows the thumb, a panel enters once (`printed`, `drifts`, `stamped`, `settles`).
  Only `transform`, `opacity` and `clip-path` move. With reduced motion everything is simply there, and nothing waits for an animation to be usable.
- **Colour band** (`ColorBand`): opening of the pages without an album photo. One tone, the title, one sentence and an object photographed on
  that very colour, so it stands on the page; without a photo, the coffee branch of the pack (`CoffeeBranch`).
- **Stamped edge** (`stamp-foot`, `stamp-head`, `stamp-paper`): the edge of the label on the pack. It is the only way two colours meet.
- **Tables** (`LabelTable`): every table is the paper label of the pack, a real `<table>` with caption and headers, at most three columns on the phone
  when the cells have sentences. The contents live in `src/lib/storeTables.ts` and go to the page and to the HTML made at build time.
- **Help pages** (`HelpPage`): shipping, returns, questions, contact, tracking and legal texts share one frame.
- **One left edge**: on the computer everything starts where the logo row starts, `max-w-[90rem]` with `4.5vw` at the sides. A narrower
  text limits its own width and keeps that edge. The photo pages start at the second half.
- **Guides** (`src/content/guides.ts`): kept with the code, with their own photo, tables and steps. An article published in the admin with the same address wins.
- **E-mails**: see `docs/emails.md`. **Prices and changes by WhatsApp**: see `docs/dono.md`.
- **Lines, not cards.** Lists are separated by hairlines (`FactList`, `RowLink`). A border around something means it can be chosen (`choiceRow`, `choicePill`).
- **One action per screen.** On the phone the coffee and the club bring their own bar (`ActionBar`) with price and button, in place of
  the store menu. Nothing floats over it.
- **One thing to say** (empty cart, payment result, missing page): `Notice`, with a pose of the Tião, a title and the way on.
- Touch targets have 44px or more, form text 16px, reading text 15px or more. Sentence case, no emoji, no slogans.
- Photos live in `public/images/loja` in the same warm window light, 4:5, up to five widths; the facts of the store in `src/lib/storeInfo.ts`.
- Voice: the way the counter talks. A title says something true ("Quem torra é quem serve"), the sentence under it says what happens to you ("a gente mói e manda").
  Questions are the ones people ask. No slogan that would fit another coffee brand.
- Text on gold is `brown-deep`; gold text on a light background is `gold-ink`. Fonts are served from `public/fonts`.
- The Tião (`public/tiao`) is the mascot. On the phone he is the middle button of the menu or sits in the action bar; on the computer, in the
  page margin. He does not appear at the checkout, sign-in, admin or TV. No countdown, no invented scarcity, no reviews that nobody wrote.
