# WILDCRAFT — Flora and Fauna of India

**Explore. Discover. Protect.** A responsive, Minecraft-inspired biodiversity explorer for flora and fauna of the Indian Subcontinent.

## Run locally

```bash
npm install
npm run dev
```

Create a production bundle with `npm run build`, then preview it with `npm run preview`.
Run the browser interaction checks with `npm run test:e2e` (Chromium).

## What is included

- A voxel-style landing page and seven explorable biome pages.
- A searchable field guide with group and conservation status filters, source-linked profiles, taxon-scope notes, and a clickable virtual forest. Every named biome species has a matching profile.
- Conservation missions, randomized learning quizzes, XP, levels, badges, and guest progress saved in local storage.
- A Leaflet map with selected national parks, a wildlife sanctuary, biosphere reserves, and biodiversity hotspot reference points. OpenStreetMap markers are approximate learning references, not legal boundaries or species-range maps.
- Seven short lessons covering biodiversity, food webs, habitat change, climate, conservation, illegal trade, and recovery work.
- Responsive layouts, keyboard-focus styles, reduced-motion support, and no sign-in requirement.

## Stack

React 19, TypeScript, Vite, Framer Motion, Lucide, Leaflet, and React Leaflet. The project is a static Vite app and can be deployed to Vercel or any static hosting service.

## Data notes

Species records are a curated educational guide, not a live biodiversity database. Each profile links to the source used for its conservation status and natural-history summary. Status is shown at the global scale unless a profile says otherwise; a few profiles explicitly describe the scope of a parent-species assessment or cite a non-IUCN source. The field-guide review date is **16 November 2026**; open the linked source to confirm the assessment date and scope. IUCN categories describe extinction risk, and the IUCN Red List is updated periodically. Population figures are included only with the assessment year or source scope stated.

Selected references include the [IUCN Red List](https://nrl.iucnredlist.org/), [Wildlife Institute of India](https://www.wii.gov.in/), [National Fisheries Development Board](https://nfdb.gov.in/), [Convention on Migratory Species](https://www.cms.int/), [Botanical Survey of India](https://bsi.gov.in/), and [CITES](https://cites.org/). A profile's source link takes precedence over this overview.

## Guest progress

Player name, discoveries, quest completions, quiz answers, XP, and badges are stored in this browser under `wildcraft-guest-progress-v1`. No authentication or server storage is configured.

## Map tiles and attribution

The map loads tiles from OpenStreetMap's standard tile service and displays its required attribution. A network connection is needed to render map tiles.

## Deployment

The GitHub repository is `Raghav072/flora_fauna`. Install dependencies, run `npm run build`, and deploy the generated `dist/` folder to Vercel or another static host.
