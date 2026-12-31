# Throwmetrix 🎯

**The Premier Track & Field Throwing Performance Platform**

Throwmetrix is a specialized, mobile-first performance and biomechanical analytics platform designed exclusively for Track & Field throwing athletes and coaches across Shot Put, Discus Throw, Javelin, and Hammer Throw. Combining computer vision, AI-driven movement analysis, and field-optimized ergonomics, Throwmetrix turns smartphone video footage into instant, plain-language technique coaching between throws in the ring or on the runway.

---

## 🌟 Core Architecture & Capabilities

### 1. 2027 Bento Grid & Field-Mode Ergonomics
- **Bento Card Dashboard:** Modular, scannable data density putting key metrics, recent clips, and session summaries front and center without clutter.
- **Adaptive Responsive Layout:** Custom flexbox breakpoint engine that transitions cleanly from mobile portrait to tablet and desktop viewports.
- **Field-Mode Touch Ergonomics:** Built for bright sunlight and chalk-covered hands. Oversized interactive touch targets (minimum 56×56 pt), high-contrast accessibility pairings, tactile/visual tap feedback, and streamlined one-thumb workflows.

### 2. Centralized Semantic Design System
- Single source of truth design token layer (`App/constants/theme.js`) standardizing colors, typography scales, 8pt spacing grids, border radii, card elevation shadows, and transition timing.

### 3. Strict Event-Scoped Backend Architecture
- **Hierarchical Scoping:** Reorganized under `events/{eventId}/...` across Firebase Realtime Database and Firebase Storage:
  ```
  events/{eventId}/
  ├── metadata            # Discipline, date, weather, venue, ownerId, members
  ├── attempts/{attemptId} # Distance, sector status, wind, athleteId, timestamp
  ├── measurements        # Metric & imperial mark records
  ├── media/{mediaId}     # High-speed video uploads, thumbnails, frame data
  └── analysis/{analysisId} # Structured AI kinematic breakdowns & coaching cues
  ```
- **Least-Privilege Security Rules:** Firebase Realtime Database and Storage rules strictly validate authentication, event ownership/team membership, content types (video/mp4, video/quicktime), and file size boundaries, preventing cross-event data leakage.

### 4. Plain-Language AI Coaching Pipeline
- Powered by Gemini multimodal vision models.
- Translates raw biomechanical measurements (release velocity, delivery angle, separation angles, block leg extension) into direct, actionable coaching cues that throwers can apply immediately on their next attempt—free of unexplained academic jargon.

---

## 🛠 Tech Stack

- **Framework:** [React Native](https://reactnative.dev/) (v0.88+) / [Expo](https://expo.dev/) (SDK 58+)
- **Navigation:** React Navigation v7 (Bottom Tabs & Native Stack)
- **Database & Auth:** Firebase Authentication, Firebase Realtime Database
- **Cloud Storage:** Firebase Storage
- **AI & Kinematics:** Google Gen AI SDK (`@google/genai`)
- **Video Playback & Capture:** `expo-video`, `expo-image-picker`
- **Audio:** `expo-audio`

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18.x or v20.x LTS recommended)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (macOS with Xcode) or Android Emulator (Android Studio)
- Physical device with the [Expo Go](https://expo.dev/go) app (optional for on-field testing)

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/your-org/throwmetrix.git
   cd throwmetrix/App
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables:
   Create a `.env` file inside the `App/` directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   FIREBASE_API_KEY=your_firebase_api_key
   FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   FIREBASE_DATABASE_URL=https://your_project.firebaseio.com
   FIREBASE_PROJECT_ID=your_project_id
   FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   FIREBASE_MESSAGING_SENDER_ID=your_messaging_id
   FIREBASE_APP_ID=your_app_id
   ```

4. Start the Development Server:
   ```bash
   npm start
   # or with cache cleared:
   npm run "fresh start"
   ```

5. Run Automated Tests:
   ```bash
   npm test
   ```

---

## 🔒 Security Rules & Database Deployment

Throwmetrix rules enforce granular event-level authorization.

Deploy the database and storage rules using the Firebase CLI:
```bash
firebase deploy --only database,storage
```

- Realtime Database rules: `database.rules.json`
- Storage rules: `storage.rules`

---

## 📱 Build & Deployment

Throwmetrix uses EAS (Expo Application Services) for automated cloud builds and over-the-air updates.

1. Configure EAS:
   ```bash
   eas login
   eas project:init
   ```

2. Trigger a production build:
   ```bash
   # iOS
   eas build --platform ios --profile production

   # Android
   eas build --platform android --profile production
   ```

---

## 📄 License
Proprietary software. All rights reserved. Built for elite throwing coaches and athletes worldwide.
