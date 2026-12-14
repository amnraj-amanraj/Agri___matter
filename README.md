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
- **Accounts and profiles:** Firebase Authentication handles email/password accounts; farmer profile documents are stored in Firestore. Farm and crop settings remain in browser storage.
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

Create a `.env.local` file in the repository root when configuring Firebase, live Mandi prices, or the optional AI integration:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_web_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_web_app_id
DATA_GOV_API_KEY=your_data_gov_in_api_key
DATA_GOV_MANDI_RESOURCE_ID=your_agmarknet_resource_id
GEMINI_API_KEY=your_gemini_api_key
```

The Firebase values above are the public web-app configuration from Firebase Console → Project settings → Your apps. They are required to enable email/password sign-in and Firestore profile storage. Do not put Firebase service-account credentials in client environment variables.

`DATA_GOV_API_KEY` and `DATA_GOV_MANDI_RESOURCE_ID` are required for live Mandi prices. `GEMINI_API_KEY` is optional and is used by the AI integration. Keep `.env.local` uncommitted. The Mandi and Gemini credentials are private server-side values and must not use the `NEXT_PUBLIC_` prefix; Firebase web-app settings are public client configuration, not service-account credentials.

If the Mandi credentials are not configured, the API reports a configuration error and the interface does not show invented prices.

### Enable Firebase Authentication and Firestore

1. In Firebase Console, enable the **Email/Password** sign-in provider and create a Cloud Firestore database.
2. Register or reuse the Firebase web app for this project and set the four `NEXT_PUBLIC_FIREBASE_*` values above in `.env.local`.
3. Add the Firebase project's CLI alias with `firebase use --add`, then deploy the included profile rules:

   ```bash
   firebase deploy --only firestore:rules
   ```

4. Restart the Next.js server after changing `.env.local`.

The app writes profiles to `users/{uid}`. Firestore rules restrict each profile to its owner and prevent changes to `uid`, `email`, `createdAt`, and `role`. The Admin route additionally requires a trusted Firebase Authentication custom claim (`admin: true`); never grant that claim from client code or a user-editable profile field. Account sessions persist through Firebase Authentication. Farm and active-crop settings are still stored locally per signed-in UID, not in Firestore.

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
| `/login` | Email/password sign-in and password reset |
| `/signup` | Farmer account registration |
| `/onboarding` | Farmer and farm preferences |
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
| `src/lib/firebase.ts` | Singleton Firebase web app, Auth, and Firestore setup |
| `firestore.rules` | Owner-only Firestore user-profile security rules |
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
