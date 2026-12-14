# AgriMatter

AgriMatter is a mobile-first agricultural decision-support application for farmers in India. It brings together localized weather, crop and soil guidance, mandi prices, and bilingual farming resources in one web app.

The active application is built with the Next.js App Router in `src/app`. Older Vite entry points (`src/App.jsx` and `src/main.jsx`) remain in the repository for reference; the commands in this guide run the Next.js application.

## Features

- **English and Hindi:** Switch languages from the application interface.
- **Weather advisories:** View local conditions and forecasts with practical field guidance.
- **Crop advisor:** Compare crop suitability using soil, irrigation, and season selections.
- **Soil health:** Review soil pH and NPK guidance.
- **Fertilizer guide:** Browse recommendations by crop growth stage, with safety guidance.
- **Crop doctor:** Explore crop issue and disease information.
- **Mandi prices:** Search official Agmarknet records by state, district, and commodity. Results include market, variety, date, and min/modal/max prices. Requests are paginated and cached; empty results are clearly identified rather than replaced with sample prices.
- **Farm planning and profiles:** Record farm details and active crops for the standalone demo experience.
- **Agriculture explorer:** Browse state-level agriculture information.
- **AI assistant:** Ask farming questions using the text and voice interface. AI integration requires server-side configuration.

## Getting Started

### Prerequisites

- Node.js 18.17 or later
- npm

### Install dependencies

From the repository root, install the locked dependencies:

```bash
npm ci
```

### Configure environment variables

Create a `.env.local` file in the repository root when configuring live Mandi prices or the optional AI integration:

```env
DATA_GOV_API_KEY=your_data_gov_in_api_key
DATA_GOV_MANDI_RESOURCE_ID=your_agmarknet_resource_id
GEMINI_API_KEY=your_gemini_api_key
```

`DATA_GOV_API_KEY` and `DATA_GOV_MANDI_RESOURCE_ID` are required for live Mandi prices. `GEMINI_API_KEY` is optional and is used by the AI integration. Keep real credentials in `.env.local`, do not commit that file, and do not prefix private keys with `NEXT_PUBLIC_`. Credentials are read by server-side API routes only.

If the Mandi credentials are not configured, the API reports a configuration error and the interface does not show invented prices.

### Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If port 3000 is already in use, start the app on another port:

```bash
npm run dev -- -p 3001
```

## Application Routes

| Route | Description |
| --- | --- |
| `/` | Landing page and agriculture explorer |
| `/dashboard` | Farmer overview and quick actions |
| `/mandi` | Official mandi price search |
| `/weather` | Weather forecasts and farming advisories |
| `/crop-advisor` | Crop suitability recommendations |
| `/soil-health` | Soil pH and NPK guidance |
| `/fertilizer-guide` | Stage-wise fertilizer guidance |
| `/crop-doctor` | Crop issue and disease information |
| `/ai-assistant` | Text and voice farming assistant |
| `/farm-plan` | Farm planning |
| `/profile` | Farmer profile |

## Development Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run lint` | Run ESLint checks |
| `npm run build` | Create a production build and check types |
| `npm run start` | Serve the production build |

To run a production build locally:

```bash
npm run build
npm run start
```

## Project Structure

| Path | Purpose |
| --- | --- |
| `src/app/` | Next.js pages, layouts, and API routes |
| `src/app/api/` | Server-side routes for weather, advice, AI, and Mandi data |
| `src/components/` | Shared interface components and farmer tools |
| `src/context/` | Authentication, language, and theme providers |
| `src/data/` | Application datasets, including the static state/district mapping |
| `src/data/india-districts.json` | Bundled state, union territory, and district options |
| `src/lib/` | API clients, advisory logic, translations, and data normalization |
| `src/types/` | Shared TypeScript types |

Farmer-facing translations are maintained in `src/lib/translations.ts`. The Mandi state and district selectors use bundled data and do not depend on which markets reported prices on a given day.

## Data and Safety

- Live mandi prices are displayed only when returned by the official data.gov.in Agmarknet API. Prices are per quintal; check the date, quality, and terms with the local market before selling.
- Weather information and market records can change. Confirm time-sensitive details with the relevant local or official source.
- State-level income and land-holding figures are based on the referenced NSS Report No. 587 and Agriculture Census 2015–16 data. Fields that have not been independently verified are labelled in the interface.
- Crop, soil, and fertilizer information is general guidance, not a substitute for local expertise or a soil test. For exact fertilizer doses, consult a soil test report or a local agriculture officer.
- Scheme eligibility, deadlines, and other administrative details should be confirmed with the relevant government department.

## Contributing

When contributing:

1. Keep farmer-facing copy in `src/lib/translations.ts` and preserve both English and Hindi experiences.
2. Keep private credentials on the server and out of client-side code.
3. Include source notes for new government or agricultural datasets.
4. Run `npm run lint` and `npm run build` before submitting changes.
