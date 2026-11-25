# PlanMyDiet

> AI-powered personalized  meal planning and nutrition tracking application.

PlanMyDiet crafts personalized, culturally grounded 7-day Indian  meal plans tailored to individual biometric baselines, lifestyle rhythms, and dietary preferences. It integrates Gemini 2.5 flash for smart recipe curation, real-time nutrient calculation, dynamic food logging, an empty-start grocery pantry with serving scalers, fun corner to learn facts about about nutrition and seamless session persistence.

---

## Features

- **Personalized Biometric Questionnaire & Baseline Analysis**:
  - Multi-step onboarding assessing age bracket, biological sex, height, weight, daily activity level, sleep rhythm, water intake, dietary framework, and allergen exclusions.
  - Automated BMI and Resting Metabolic Rate (BMR) calibration using the Mifflin-St Jeor formula to derive healthy daily caloric and macro targets.

- **AI-Powered 7-Day Meal Planning**:
  - Leverages Google Gemini (`gemini-2.5-flash` via `@google/genai`) grounded in an authentic dataset of 850+ Indian dishes.
  - Strict Ajv JSON Schema validation with automatic retries and a deterministic fallback algorithmic planner when running offline or without an API key.
  - Balanced 2–3 dish combinations per meal (base, main, side, and complete dishes).

- **Interactive Weekly Meal Dashboard**:
  - Day-by-day navigation (Monday through Sunday) with visual meal cards and course categorization.
  - Update dish functionality to tailor individual meal components.
  - Visual completion tracking with day check-badges.

- **Detailed Recipe & Culinary Instruction Pages**:
  - Comprehensive ingredient breakdowns and macronutrient profiles.
  - Step-by-step cooking procedures, preparation times, and dish role tags.
  - Direct actions to log meals or add recipe ingredients to the grocery list.

- **Dynamic Food Intake Logging**:
  - Log recommended planned meals or log different custom meals with live search across 850+ Indian dishes.
  - Quick portion controls (`0.5x`, `0.75x`, `1.0x`, `1.25x`, `1.5x`, `2.0x`) and custom multipliers.
  - Add personal notes, edit portions, and delete food logs.

- **Analytics from Actual Food Intake**:
  - Today's Nutrition metrics (calories, protein, carbs, fats, fiber, iron, calcium) calculated exclusively from logged meals.
  - Clear `"NOT TRACKED YET"` indicator on untracked days.
  - Week at a glance chart displaying logged daily intake and average consumption calculated across active tracking days.

- **Empty-Start Grocery Pantry & Serving Scaler**:
  - Grocery list starts completely empty and populates only when the user explicitly adds a meal.
  - Dynamic serving multiplier (1–12 servings) that recalculates ingredient quantities in real time.
  - Interactive grocery checklist with persistent checked items.

- **Weekly Feedback & Adaptive Progression**:
  - Post-week reflection capturing completion statistics, digestive sensations, budget comfort, and dish satisfaction verdicts (*Cook Again* vs *Swap*).
  - One-click progression flow to generate the subsequent week's meal plan.

- **Full Application State & Session Persistence**:
  - Hash-based URL routing (`#/dashboard/:day`, `#/recipe/:day/:slot`, `#/questionnaire/:step`, `#/grocery`, `#/feedback`).
  - Refreshing any view retains active state, selected days, entered questionnaire inputs, and open recipe pages without redirecting to landing or regenerating meal plans.
  - Local SQLite persistence powered by Node's native `node:sqlite`.

---

## Tech Stack

- **Frontend**:
  - React 18 (`react`, `react-dom`)
  - Vite 5 (`vite`, `@vitejs/plugin-react`)
  - Modern CSS (Custom properties, responsive flexbox/grid, keyframe animations)
  - HTML5 & Canvas/SVG graphics

- **Backend**:
  - Node.js (v20+ / v24)
  - Express 4 (`express`, `cors`)
  - Built-in SQLite (`node:sqlite` in WAL mode)
  - CSV Parser (`csv-parse`)
  - Dotenv (`dotenv`)

- **AI & Validation**:
  - Google Gemini API (`@google/genai`, model `gemini-2.5-flash`)
  - Ajv (`ajv` v8) JSON Schema validation

---

## Project Structure

```text
PlanMyDiet/
├── client/                     # Frontend Single Page Application
│   ├── public/                 # Static assets & meal dish imagery
│   ├── src/                    # React components, pages & stylesheets
│   │   ├── App.jsx             # Main router, session restore & global state
│   │   ├── PlanDashboard.jsx   # Weekly meal dashboard & nutrition analytics
│   │   ├── MealDetailsPage.jsx # Recipe detail view & cooking instructions
│   │   ├── FoodLogModal.jsx    # Food logging modal with dish search & portions
│   │   ├── GroceryListPage.jsx # Empty-start grocery pantry with serving scaler
│   │   ├── WeeklyFeedbackPage.jsx # Weekly feedback reflection & next week generation
│   │   ├── BmiAnalysisPage.jsx # Metabolic baseline and BMI step
│   │   ├── QuestionnaireStep.jsx # Dynamic questionnaire question step
│   │   ├── QuestionnaireNav.jsx  # Questionnaire top progress navigation
│   │   ├── LandingPage.jsx     # Welcome landing page
│   │   ├── groceryUtils.js     # Ingredient extraction & grocery consolidation
│   │   └── styles.css          # Global typography and base styles
│   ├── package.json            # Frontend dependencies & scripts
│   └── vite.config.js          # Vite bundler configuration
├── server/                     # Backend REST API & Planning Engine
│   ├── data/                   # Dataset & runtime SQLite database
│   │   └── Indian_Food_Nutrition_Processed.csv # 850+ Indian dishes dataset
│   ├── src/                    # Server logic & API endpoints
│   │   ├── index.js            # Express server entrypoint & REST routes
│   │   ├── db.js               # SQLite database layer (sessions, plans, logs)
│   │   ├── dishes.js           # CSV parsing, dish tagging, role & macro filters
│   │   └── lib.js              # AI planning (Gemini 2.5 Flash), fallback planner, nutrition math & Ajv validation
│   ├── .env.example            # Backend environment configuration template
│   └── package.json            # Backend dependencies & scripts
├── design/                     # UI/UX design mockups & reference imagery
├── docs/                       # Architecture & prompt documentation
├── .env.example                # Root environment template
├── .gitignore                  # Git ignore rules
├── LICENSE                     # MIT License
└── README.md                   # Project documentation
```

---

## Local Setup

### Prerequisites

- [Node.js](https://nodejs.org/) (v20.0.0 or higher recommended, tested on Node v24)
- npm (v9 or higher)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Disha-shrivastava26/PlanMyDiet-Project-.git
   cd PlanMyDiet-Project-
   ```

2. **Install backend dependencies**:
   ```bash
   cd server
   npm install
   ```

3. **Install frontend dependencies**:
   ```bash
   cd ../client
   npm install
   ```

---

## Environment Variables

Configure backend environment variables by copying `.env.example` in the `server` directory:

```bash
cd server
cp .env.example .env
```

Open `server/.env` and configure:

```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

> **Note**: `GEMINI_API_KEY` is optional. If left blank or if quota limits are reached, the application automatically uses the built-in deterministic algorithmic planner with zero disruptions to the user experience. Never commit your `.env` file to version control.

---

## Running the Application

1. **Start the backend server**:
   ```bash
   cd server
   npm run dev
   ```
   The backend API will start on `http://localhost:5000`. On boot, it cleans and parses the 850+ dish nutritional dataset into memory.

2. **Start the frontend client**:
   In a separate terminal window:
   ```bash
   cd client
   npm run dev
   ```
   Open your browser and navigate to `http://localhost:5173`.

### Production Build

To build the client application for production:

```bash
cd client
npm run build
```

Production assets will be output to the `client/dist/` directory.

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
