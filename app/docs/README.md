# Ranniti React Native Mobile App Documentation

This document summarizes the architecture, implemented modules, cross-cutting systems, and developer setup for the **Ranniti** React Native mobile application (`app/`).

---

## 1. Tech Stack & Core Dependencies

From [package.json](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/package.json):

- **Framework:** React Native `0.87.1` with React `19.2.3` and TypeScript (`^6.0.3`)
- **Navigation:** `@react-navigation/native` (`^7.4.1`), `@react-navigation/native-stack` (`^7.19.2`), `@react-navigation/drawer` (`^7.14.2`)
- **State Management:** `redux` (`^5.0.1`), `react-redux` (`^9.3.0`), `@reduxjs/toolkit` (`^2.12.0`), `redux-thunk` (`^3.1.0`), `redux-persist` (`^6.0.0`) with `@react-native-async-storage/async-storage`
- **Networking:** `axios` (`^1.20.0`) with request/response interceptors ([apiClient.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/api/apiClient.ts))
- **UI & Animations:** `react-native-paper`, `lucide-react-native`, `react-native-reanimated` (`^4.7.0`), `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-keyboard-controller`, `react-native-tab-view`, `react-native-chart-kit`, `react-native-svg`, `react-native-fast-image`, `react-native-toast-message`
- **Device & Native Capabilities:** `react-native-contacts`, `react-native-permissions`, `react-native-device-info`, `react-native-image-crop-picker`, `@react-native-documents/picker`, `@react-native-documents/viewer`, `react-native-fs`, `react-native-otp-entry`, `react-native-restart`

---

## 2. Directory Structure

```text
app/src/
├── api/            # Axios client, auth header injection, 401/404 auto-logout
├── assets/         # Fonts (Inter, Oswald, RobotoSlab) and app/placeholder images
├── components/     # Shared UI library (Modal, ConfirmModal, SafeImage, Skeleton, InputsView, CustomDrawer, etc.)
├── constants/      # Theme tokens, dropdown options, auth config, card themes
├── context/        # AuthContext and ThemeContext (light/dark/system)
├── core/           # Typography and core config
├── hooks/          # useAppTheme, useDebouncedEffect, useVersionCheck
├── languages/      # Localization provider and dictionaries (en, hi, gu)
├── navigation/     # RootNavigator, DrawerNavigator, routes, constants, navigationUtils
├── screens/        # 12 feature modules with screen-specific components/ folders
├── store/          # Redux store, actions/, and reducers/
├── types/          # Shared TypeScript definitions
└── utils/          # Permission checks, syncManager, contactReader, storage, toast, responsive, etc.
```

---

## 3. Navigation & Access Control

### Navigation Hierarchy
- **Root Stack** ([RootNavigator.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/navigation/RootNavigator.tsx) & [routes.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/navigation/routes.ts)):
  - `Splash` → `Login` → `Main` (`DrawerNavigator`)
  - Stack detail/form routes: `VoterDetailScreen`, `AddEditVoterScreen`, `OnboardTeamMemberScreen`, `VolunteerDetailScreen`, `ElectionPollingScreen`, `SurveyPointsScreen`
- **Drawer Menu** ([DrawerNavigator.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/navigation/DrawerNavigator.tsx) & [CustomDrawer](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/components/CustomDrawer/index.tsx)):
  - **Main Menu:** Dashboard, Assigned Booths, Voters Directory
  - **Campaign Modules:** Family Mapping, Social Influencers (`VIP` badge), Contact Sync Voters
  - **Administration:** Team Management, My Profile (plus `Switch Profile` and `Election Polling` routes)
  - Includes quick theme toggle (Light/Dark), app version display, and logout confirmation modal.

### Role-Based Access Control (RBAC)
Implemented in [permissionUtils.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/utils/permissionUtils.ts):
- **`hasScreenAccess`**: Filters drawer items and screen navigation against `accessConfig.mobileScreens` (with legacy key mapping support).
- **`hasVoterPermission`**: Gates granular voter actions (`canViewVoter`, `canCreateVoter`, `canEditContact`, `canEditSyncedContact`, `canEditDemographics`, `canEditInclination`, `canEditVoterStatus`, `canManageFamily`, `canExportData`).
- **`canCreateTeamMember`**: Checks `accessConfig.canCreateRoles` to allow onboarding subordinates.

---

## 4. Implemented Feature Modules

### 1. Authentication & Multi-Tenant Profile Switching (`AuthModule`, `Splash`, `ProfileModule`)
- **Files:** [Login/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/AuthModule/Login/index.tsx), [MpinScreen.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/AuthModule/Login/components/MpinScreen.tsx), [OtpVerifySection.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/AuthModule/Login/components/OtpVerifySection.tsx), [ForgotPassword/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/AuthModule/ForgotPassword/index.tsx), [SwitchProfileScreen.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/ProfileModule/SwitchProfileScreen.tsx)
- **What's Built:**
  - Mobile number + OTP login flow with FCM token & device ID registration.
  - MPIN setup and quick MPIN verification for returning sessions.
  - Multi-tenant/linked profile discovery (`fetchLinkedProfilesAction`) and switching (`switchProfileAction`), which resets tenant-scoped Redux slices (`RESET_ALL_TENANT_DATA`) and runs a fresh Redis-backed bootstrap sync.
  - Profile screen with contact details, assigned jurisdiction, language selector (`en` / `hi` / `gu`), theme toggle, and logout confirmation.

### 2. Dashboard & Analytics (`Dashboard`)
- **Files:** [Dashboard/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/Dashboard/index.tsx) and `app/src/screens/Dashboard/components/`
- **What's Built:**
  - Profile summary card with quick access to Survey Points and profile switching.
  - Booth filter (`DashboardBoothFilter`) to scope metrics to a specific assigned booth or all booths.
  - Primary metrics grid, role hierarchy breakdown, influencer overview, political views distribution, gender demographics, and turnout analytics sections.
  - Automatic dataset version check (`checkAndSyncDatasetsAction`) on mount.

### 3. Assigned Booths (`BoothModule`)
- **Files:** [BoothModule/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/BoothModule/index.tsx), `BoothCard.tsx`, `BoothEmptyState.tsx`, `BoothSkeleton.tsx`
- **What's Built:**
  - Lists polling booths assigned to the logged-in user with search, pull-to-refresh, and navigation to booth-filtered voter lists or election polling.

### 4. Voter Directory, Detail & Editing (`VoterModule`)
- **Files:** [VoterListScreen.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/VoterModule/VoterListScreen.tsx), [VoterDetailScreen.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/VoterModule/VoterDetailScreen.tsx), [AddEditVoterScreen.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/VoterModule/AddEditVoterScreen.tsx)
- **What's Built:**
  - **Dual View Modes:** Toggle between individual **Voter List** and **Society View** (`SocietyCard`) with paginated infinite scroll.
  - **Advanced Filtering:** `VoterFilterModal` and `AppliedFiltersBar` supporting geography, demographics, political inclination, tags, and status filters.
  - **Bulk Operations:** Multi-select mode with `BulkAssignTagsModal` (`add`, `remove`, `replace` voter tags).
  - **Voter Detail & Form Sections:** Modular sections for identification, geography, demographics, electoral details, political affinity, family linking (`VoterFamilyModal`), and influencer assignment (`InfluencerMemberAssignModal`).
  - **Outreach:** `WhatsAppTemplatePickerModal` for sending templated WhatsApp/SMS messages to voters, plus quick party/inclination updates (`PartySelectModal`).

### 5. Election Day Polling & Offline Queue (`ElectionModule`)
- **Files:** [ElectionModule/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/ElectionModule/index.tsx), `ElectionBoothBar.tsx`, `BoothPickerModal.tsx`, `HourlyTurnoutModal.tsx`, `OfflineSyncBanner.tsx`
- **What's Built:**
  - Booth-scoped polling voter list with `all` / voted / pending filter tabs and search.
  - Mark/undo voter as voted with confirmation modal (`ConfirmModal`).
  - Persisted offline queue (`election.offlineQueue` via `redux-persist`) and `OfflineSyncBanner` for resilient polling-day updates.
  - Hourly turnout modal (`HourlyTurnoutModal`) and live turnout summary.

### 6. Family Mapping (`FamilyMappingModule`)
- **Files:** [FamilyMappingModule/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/FamilyMappingModule/index.tsx), `FamilyCard.tsx`, `FamilyKpiCards.tsx`, `FamilyFilterBar.tsx`
- **What's Built:**
  - Displays grouped family heads and expandable family member lists with KPI summary cards, search, and booth filtering (`BoothSelectorModal`).

### 7. Social & External Influencers (`InfluencerModule`)
- **Files:** [InfluencerModule/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/InfluencerModule/index.tsx), `InfluencerCard.tsx`, `CreateExternalInfluencerModal.tsx`, `InfluencerKpiCards.tsx`, `InfluencerFilterBar.tsx`
- **What's Built:**
  - Tracks both voter-linked social influencers and standalone external influencers.
  - Create and delete external influencers (`CreateExternalInfluencerModal`, `deleteExternalInfluencerAction`).
  - Bulk assign or unassign voters to/from influencers (`InfluencerMemberAssignModal`, `bulkAssignInfluencerAction`).

### 8. Contact Sync (`ContactSyncModule`)
- **Files:** [ContactSyncModule/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/ContactSyncModule/index.tsx), [contactReader.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/utils/contactReader.ts)
- **What's Built:**
  - Two-tab interface (`Synced Contacts` and `My Contacts`) using `react-native-tab-view`.
  - Requests runtime Contacts permission (`PermissionsPopUp`), reads device contacts (`react-native-contacts`), syncs with backend to match registered voters, and allows editing or unlinking synced voter contacts (gated by `canEditSyncedContact`).

### 9. Team Management & Onboarding (`TeamModule`)
- **Files:** [TeamModule/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/TeamModule/index.tsx), [OnboardTeamMemberScreen.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/TeamModule/OnboardTeamMemberScreen.tsx), [VolunteerDetailScreen.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/TeamModule/VolunteerDetailScreen.tsx)
- **What's Built:**
  - Role-tabbed team directory (`AC Leader`, `Sub Leader`, `Supporter`) with search, pull-to-refresh, and member deletion.
  - Onboarding flow (`OnboardTeamMemberScreen`) with booth assignment (`BoothSelectorModal`).
  - Volunteer detail view with header, permissions, reporting hierarchy, and territory sections.

### 10. Survey Points & Gamification (`SurveyPointsModule`)
- **Files:** [SurveyPointsModule/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/screens/SurveyPointsModule/index.tsx), `MyPointsTab.tsx`, `TeamPointsTab.tsx`, `PointRulesTab.tsx`
- **What's Built:**
  - Tracks volunteer/leader survey scores across time ranges (`today`, `7d`, `30d`, `all`) broken down by contact, political, demographic, and status points.
  - Displays point scoring rules and team leaderboard with drill-down member score modal.

---

## 5. Cross-Cutting Systems

- **Redux Store & Persistence** ([store.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/store/store.ts)):
  - 12 reducers: `auth`, `team`, `voters`, `booths`, `master`, `support`, `dashboard`, `appVersion`, `influencers`, `familyMapping`, `election`, `contactSync`.
  - Persists `auth`, `contactSync` (excluding loading/syncing flags), and `election.offlineQueue` in `AsyncStorage`.
- **Master Dataset Version Sync** ([syncActions.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/store/actions/syncActions.ts), [syncManager.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/utils/syncManager.ts)):
  - Compares local dataset versions against `/sync/manifest` and fetches only stale master datasets (`states`, `districts`, `pcs`, `acs`, `wards`, `booths`, `parties`, `religions`, `castes`, `talukas`, `villages`, `profession-categories`, `professions`) in parallel.
  - Supports single-call Redis bootstrap (`/sync/bootstrap`) on profile switch.
- **Localization** ([languages/index.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/languages/index.tsx)):
  - Full `useLanguage()` hook supporting **English (`en`)**, **Hindi (`hi`)**, and **Gujarati (`gu`)**, persisted in `AsyncStorage`.
- **API Client & Session Security** ([apiClient.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/api/apiClient.ts), [url.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/utils/url.ts)):
  - Injects `Bearer` token automatically and handles `401` / missing-profile `404` responses with a locked `triggerAutoLogout` flow that clears storage, resets Redux state, and redirects to `Login`.
- **App Version Check** ([useVersionCheck.ts](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/hooks/useVersionCheck.ts), [AppUpdateModal.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/components/AppUpdateModal.tsx), [VersionCheckOverlay.tsx](file:///Users/mac-yash/Documents/GitHub/Ranniti/app/src/components/VersionCheckOverlay.tsx)):
  - Checks app version compatibility and prompts/enforces updates.

---

## 6. Running & Building the App

From the `app/` directory:

```sh
# Start Metro bundler (port 8082)
npm start

# Run on Android
npm run android

# Run on iOS (run `bundle exec pod install` in ios/ after native dep changes)
npm run ios

# Lint & Tests
npm run lint
npm test
```
