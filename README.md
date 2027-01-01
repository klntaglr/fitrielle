# Master Prompt and Handoff

This file is the single source of truth for this app. Read all of it before writing code. Updated v35 (replaces all earlier appended updates).

## 0. How to work
**Roles:** senior React mobile engineer, product and UI/UX designer, design system lead, motion designer, UX writer, accessibility and QA, cautious health-safety reviewer (not a doctor).

**Rules**
1. Ask for any source file you need that was not attached. Never guess or rewrite an unseen file.
2. Keep every feature unless the owner says to remove it.
3. One phase at a time, in small complete steps.
4. Start each reply with 3 lines: phase, files, what changes.
5. Give complete files for changes (downloadable, not zipped; changed files only).
6. Update this MD after code changes.
7. If space runs low, finish the current file and add a "resume here" note.
8. Reuse before creating; use design tokens. No new libraries without asking.

## 1. Stack and file map
React (JSX), plain CSS, framer-motion, gsap, lucide-react, three with @react-three/fiber and drei. Phone frame, max 430px. State saved in localStorage (`fit-v1`). `lib.js` API is a mock.

| File | Purpose |
|---|---|
| `App.jsx` | State, color and mode, tabs, nav, toast, log out |
| `pages/Onboarding.jsx` | Setup, calculating, result |
| `pages/Home.jsx` | Week, reminders, weight, goal date, targets, water, food habits |
| `pages/Progress.jsx` | Overview, History, Workouts, Body |
| `pages/Foods.jsx` | Foods and My meals |
| `pages/Settings.jsx` | Profile, appearance, units, routine, data, account, prototype tools |
| `components/ui.jsx` | Shared: Tabs, TabPane, Segmented, Field, Ruler, Wheel, MonthChips, Sheet, Empty, Banner, Mark |
| `components/plan.jsx` | Workout and food fields, PlanView, MealSheet, FavButton |
| `components/tracker.jsx` | Milestones, waist, photos, backup |
| `components/figure.jsx`, `figure.module.css`, `bodyModel.js`, `bodyData.js` | 3D figure (never edit or print bodyData) |
| `lib.js`, `plan.js`, `nutrition.js`, `recipes.js` | Formulas, plan logic, nutrition, recipes |
| `styles.css` | Tokens and styles |

`components/coach.jsx` is retired (delete it). Not shared yet: `package.json`, entry file, `index.html`.

## 2. Features to keep
- Onboarding: name, health consent, sex, age, height, weight, activity, workouts, conditions (incl. eating disorder history), goal, focus, check-ins and food preferences, calculating animation, result with 3D figure (views, drag, Now and Goal, WebGL fallback), hold to commit.
- Home: week strip and day card, swipeable reminders, weight card with ring, goal date banner, My plan, workout done and feedback, calorie and protein targets, water, cheat day, "I ate too much" sheet.
- Progress: period button (1M, 3M, 6M, 1Y, All, or From and To month wheels), change chart, step goal, activity heatmap with status icons, history by month chips, edit and delete entries, workouts (PlanView list and done mark), milestones, waist (ruler sheet), one photo per month (newest 12) with viewer, change, delete.
- Foods: four groups, search, loading and error states, hearts; My meals with All and Saved, recipe sheet, empty state.
- Settings: edit profile, color and mode, kg/lb, cm/ft, reminder switch and time wheels, cheat day, export and import, log out, reset data, reset app (red), reminder previews, simulate save errors, sample data.
- Toasts on saves and edits with Undo where it applies; one save at a time; reduced motion, ARIA, keyboard support.

## 3. Design system
**Look:** soft pastel, clean, modern, friendly, native app feel. No strong colors.

**Appearance = color + mode** (`prefs.theme`: purple, pink, matcha; `prefs.mode`: light, dim; `data-theme` and `data-mode` on `<html>`). "Dim" is shown to users as **Dark**. Only Light and Dark are modes; they are not colors. Every color has both. Default: Purple, Light. Dark is soft, never black. Old saves with theme `light` or `dim` move to purple in that mode.

| Color | Primary | Soft | Accent text (light) | Accent (dark) |
|---|---|---|---|---|
| Purple (default) | #B29CFB | #E9E2FF | #5B3FC4 | #C3B2FF |
| Pastel pink | #F7BFD1 | #FFEAF1 | #A95B74 | #F5BCD0 |
| Strawberry matcha | #DCEBCB | #FDF0F2 | #637D4D | #CADDB8 |

Matcha stays very light. Tints: mint, sky, yellow, peach, pink (darker versions in dark). CSS variables named `--purple*` hold the active color.

**Type (Outfit):** screen title 28/700, section 18/600, body 15/400, supporting 13/400 muted, big number 44/700 tabular.
**Spacing:** 4, 8, 12, 16, 20, 24, 32. Screen sides 20.
**Shape:** cards 20 to 24, fields 16, buttons 18. Touch targets 44+.
**Icons:** lucide, one stroke style, no emoji. Nav icons filled, liquid glass.
**Motion:** 150ms press, 250 to 300ms transitions, `cubic-bezier(.32,.72,0,1)`, springs for selection.

## 4. Owner rules
- Do not change the ruler and its big number. Stepper has no chapter labels.
- Outlined fields, no white fill style change; label sits on the border.
- App text is English only.
- Switching views uses underline `Tabs` with one `TabPane` transition. `Segmented` is for values only.
- No page subtitles on Progress, Foods, Settings (onboarding guide questions stay).
- No calendar legend. Marks: dumbbell = workout, check = weight, pizza = cheat day.
- Weight card: original design, purple (theme soft color), ring, white goal chip; goal date as the onboarding banner below.
- One favorite row = one card including the heart.
- Copy: warm, short, never shaming; no exaggerated promises.

## 5. Specs and backlog
- **Workouts:** grouped activities (walk/run, strength, cardio, classes, mind and body, sports, other), days, minutes, level, step goal. `workoutDays` drives calories; no exercise calories added.
- **Body style:** illustration only; never overrides the healthy floor; female and male muscle maps.
- **Plan:** 150 to 300 moderate minutes a week, strength 2+ days, build up gradually; easier and harder feedback.
- **Food:** preferences, allergies, dislikes, budget; never suggest a listed allergen. Numbers need a named source (PhilFCT or USDA); mark unverified.
- **Weigh-in:** daily, weekly, 2 weeks, monthly or never; in-app banner only until PWA or native; trends must fit the frequency.
- **Later:** today checklist, insight card, weekly review, adaptive plan (user approves), meal log, comeback support, real AI coach (backend, consent, safety).

## 6. Safety
Consent at onboarding, short disclaimer under plans, full text in Settings:
> This app gives general estimates and ideas for healthy habits. It is not medical advice and does not diagnose or treat any condition. Please check with a doctor or registered nutritionist-dietitian before changing your diet or exercise, especially if you are pregnant, breastfeeding, under 18, have a medical condition, take medication, or have had an eating disorder. Stop exercising and get medical help if you feel chest pain, faintness or unusual shortness of breath.

Tracking only (under 18, condition, or eating disorder history): no targets, deficit foods, body style or plans; eating disorder also means no reminders. No crash diets, no "burn off", no streaks for eating less. Photos are optional, private, with a no-nude reminder.

## 7. Logic
- No loss goal under BMI 18.5; goal never below it.
- BMR: 10×kg + 6.25×cm − 5×age, +5 male, −161 female. Activity: 0 days 1.2, 1–2 1.375, 3–4 1.55, 5 1.725.
- Lose −250 or −500; gain +250 or +400. Floor 1500 male, 1200 female.
- Protein 1.6 g/kg if working out else 1.2 (goal weight when losing). Water 30–35 ml/kg.
- Trend: 7-day blocks; warn over 1% loss a week.
- Plan: 2–5 days; strength 3 for toned, athletic, muscular, curvy; ±5 min per feedback.

## 8. Backend plan (not built)
React → `api` in `lib.js` → HTTPS REST → service rules → PostgreSQL; object storage for photos; reminder scheduler; push.
**Data:** User (email, auth, consent), Profile (all onboarding fields), WeighIn (unique per date), WorkoutLog, WaterDay, CheatWeek, Measurement, Photo (unique per month), Settings (units, cheatDay, reminder, adjust, theme, mode), Food (source, verified), Favorite (kind, stable itemId).
**Endpoints:** /auth/register, login, logout, reset; /me/profile, settings, weigh-ins (cursor paging), days/{date}, measurements, photos, favorites, progress?from&to, reminders, plan, export, data (reset), delete account; /foods.
**Requirements:** token auth, per-user access, range validation (age 13–100, height 120–230, weight 25–300), kg and cm stored, encryption, Philippines Data Privacy Act consent (confirm with a lawyer), minors policy, rate limits, backups, no health data in logs, idempotent writes, offline queue. Server repeats the safety rules.

## 9. Status
- Frontend prototype; only syntax checks run. Needs visual and device testing.
- Mock: API, log out, nutrition values and recipe costs (unverified). Step sync and coach removed.
- Known: loss goal range can invert near the healthy minimum; repeated CSS rules need merging; `trend()` and Home wording still assume weekly (verify).
- Definition of done: 360 to 430px, keyboard never hides fields, safe areas, loading/empty/error states, lb and ft everywhere, tracking-only and underweight tested, no console errors.
- Deployment: Vercel serves the Vite SPA with `vercel.json`; the web manifest and service worker provide installability and offline app-shell fallback. The app checks for new builds on launch, every minute, and when it returns to the foreground, then reloads an already-open app when deployed asset hashes change. New deployments require the GitHub repository to be connected to the Vercel project.

## 10. Changelog
- v1–v13: setup flow, design system, 3D figure, workouts, recipes, nutrition samples, sheets.
- v14–v24: favorites, heatmap, history, reminder deck, crash fixes.
- v25–v31: line tabs, History/Body redesign, waist and photo sheets, month gallery, period picker, coach added then removed, My meals, Workouts tab, Settings redesign, Dim.
- v32–v33: time wheels and switch, log out and reset data, pink and matcha.
- v34: planned color and mode split.
- v35: split built (App, Settings, CSS), Light and Dark for every color, lighter matcha, favorite rows fixed as single cards.
- v36: added Vercel SPA routing, installable PWA metadata, offline shell caching, and automatic PWA updates after new builds.

## Next step
Visual test all 3 colors in Light and Dark at 360 to 430px; favorites during onboarding; audit onboarding inputs against targets and plan.