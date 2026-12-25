# Ranniti Mobile App — Implemented Modules

This document details every feature module and screen implemented under `app/src/screens/` along with its Redux store integration.

---

## 1. Splash & App Version Check (`Splash/`)
- **Entry Screen**: Initial route (`SCREENS.SPLASH`) in `RootNavigator`.
- **Responsibilities**: Checks persisted auth/MPIN state, runs version check (`useVersionCheck` / `AppUpdateModal` / `VersionCheckOverlay`), and routes to `Login` or `Main` (`DrawerNavigator`).

## 2. Authentication Module (`AuthModule/`)
- **Screens**:
  - `AuthModule/Login/index.tsx` (with `MpinScreen.tsx` and `OtpVerifySection.tsx`)
  - `AuthModule/ForgotPassword/index.tsx`
- **Features**:
  - Mobile number login with OTP dispatch (`sendOtpAction`) and OTP verification (`verifyOtpAction`).
  - MPIN setup and quick MPIN verification (`verifyMpinAction`) when `IS_MPIN_SET` and a stored token are present.
  - Runtime notification permission / FCM token registration (`createFcmToken`).
  - Hydrates user profile and role permissions (`fetchProfileAndRoleAccessAction`).
- **Store**: `store/actions/auth.ts`, `store/reducers/auth.ts`.

## 3. Dashboard (`Dashboard/`)
- **Screen**: `Dashboard/index.tsx` (Drawer home)
- **Subcomponents** (`Dashboard/components/`):
  - `DashboardProfileCard` — User greeting, role badge, active election banner, and profile/switch-profile shortcuts.
  - `DashboardBoothFilter` — Filter dashboard metrics by assigned booth.
  - `PrimaryMetricsGrid` — Key campaign KPIs (total voters, booths, coverage, etc.).
  - `RoleHierarchySection` — Team hierarchy breakdown with drill-down into Team Management.
  - `InfluencerOverviewSection` — Summary of mapped social & external influencers.
  - `PoliticalViewsSection` — Party inclination / political sentiment distribution.
  - `GenderDemographicsSection` — Gender-wise voter breakdown.
  - `TurnoutAnalyticsSection` — Polling turnout analytics.
  - `DashboardSkeleton` — Loading state placeholder.
- **Survey Score Banner**: Links directly to `SurveyPointsScreen` (`SCREENS.SURVEY_POINTS`) showing 30-day survey score progress.
- **Sync Trigger**: Triggers `checkAndSyncDatasetsAction()` and `fetchAssignedBoothsAction()` on mount.
- **Store**: `store/actions/dashboard.ts`, `store/reducers/dashboard.ts`.

## 4. Assigned Booths (`BoothModule/`)
- **Screen**: `BoothModule/index.tsx`
- **Subcomponents**: `BoothCard`, `BoothEmptyState`, `BoothSkeleton`.
- **Features**:
  - Lists booths assigned to the logged-in user with paginated infinite scroll (`loadMoreAssignedBoothsAction`) and debounced search.
  - Tapping a booth navigates directly to the Voters Directory filtered for that booth (`navigatToVoters`).
- **Store**: `store/actions/booths.ts`, `store/reducers/booths.ts`.

## 5. Voters Directory & Management (`VoterModule/`)
- **Screens**:
  - `VoterModule/VoterListScreen.tsx` — Main directory with **All Voters** and **Societies** tabs (`react-native-tab-view`).
  - `VoterModule/VoterDetailScreen.tsx` — Full voter profile with sections for identification, `VoterElectoralSection`, `VoterDemographicsSection`, `VoterAffinitySection`, and family links.
  - `VoterModule/AddEditVoterScreen.tsx` — Create or edit voter records across `VoterIdentificationFormSection`, `VoterGeographyFormSection`, `VoterDemographicsFormSection`, and `VoterInfluencerFormSection`.
- **Subcomponents & Modals** (`VoterModule/components/`):
  - `VoterFilterModal` & `AppliedFiltersBar` — Multi-criteria filtering (booth, ward, gender, age, party, caste, religion, profession, tags, migrated status, etc.).
  - `VoterCard` & `SocietyCard` — List cards with quick actions.
  - `VoterViewModeToggle` — Switch between standard and compact/society views.
  - `BulkAssignTagsModal` — Multi-select voters in `selectionMode` and add/remove/replace voter tags (`booth_team`, etc.).
  - `PartySelectModal` — Quick party inclination update (`updateVoterPartyAction`).
  - `VoterFamilyModal` — Link/manage voter family members.
  - `InfluencerMemberAssignModal` — Assign voters to an influencer.
  - `WhatsAppTemplatePickerModal` — Send templated WhatsApp or SMS outreach messages to a voter.
- **Permissions**: Gated by `hasVoterPermission` (`canCreateVoter`, `canEditInclination`, `canEditDemographics`, `canEditContact`, `canManageFamily`, etc.).
- **Store**: `store/actions/voters.ts`, `store/reducers/voters.ts`.

## 6. Election Polling Day (`ElectionModule/`)
- **Screen**: `ElectionModule/index.tsx`
- **Subcomponents** (`ElectionModule/components/`):
  - `ElectionBoothBar` & `BoothPickerModal` — Switch between assigned booths during polling.
  - `OfflineSyncBanner` — Displays pending offline vote marks and sync status.
  - `HourlyTurnoutModal` — Displays hourly turnout breakdown (`fetchMobileBoothTurnoutAction`).
  - `ElectionSkeleton` — Loading placeholder.
- **Features**:
  - Filter voters by polling status (`all`, voted, pending, etc.) with search.
  - Mark voters as voted (`markMobileVoterVotedAction`) with offline queue persistence (`electionPersistConfig`) and `ConfirmModal`-guarded undo flow.
  - Quick WhatsApp/SMS outreach via `WhatsAppTemplatePickerModal`.
- **Store**: `store/actions/mobileElection.ts`, `store/reducers/election.ts`.

## 7. Family Mapping (`FamilyMappingModule/`)
- **Screen**: `FamilyMappingModule/index.tsx`
- **Subcomponents**: `FamilyKpiCards`, `FamilyFilterBar`, `FamilyCard`, `FamilyCardSkeleton`.
- **Features**:
  - Displays family heads and expandable family member groups (`fetchFamilyHeadsAction`).
  - Shows total families and total members KPIs.
  - Search and booth-level filtering via `BoothSelectorModal`.
- **Store**: `store/actions/familyMapping.ts`, `store/reducers/familyMapping.ts`.

## 8. Social & External Influencers (`InfluencerModule/`)
- **Screen**: `InfluencerModule/index.tsx`
- **Subcomponents**: `InfluencerKpiCards`, `InfluencerFilterBar`, `InfluencerCard`, `InfluencerCardSkeleton`, `CreateExternalInfluencerModal`.
- **Features**:
  - Lists voter-linked and external influencers (`fetchInfluencersAction`) with search and booth filtering.
  - Create external influencers (`CreateExternalInfluencerModal`) and delete external influencers (`deleteExternalInfluencerAction`) with `ConfirmModal`.
  - Assign or unassign voters to/from an influencer (`InfluencerMemberAssignModal`, `bulkAssignInfluencerAction`).
- **Store**: `store/actions/influencers.ts`, `store/reducers/influencers.ts`.

## 9. Contact Sync Voters (`ContactSyncModule/`)
- **Screen**: `ContactSyncModule/index.tsx`
- **Subcomponents**: `MyContactCard`, `SyncedContactCard`.
- **Features**:
  - Two-tab view (`react-native-tab-view`): **My Contacts** (device phonebook via `utils/contactReader.ts`) and **Synced Voters** (matched voters in the constituency).
  - Prompts for Contacts runtime permission via `PermissionsPopUp` when needed.
  - Syncs device contacts against backend voter records (`syncDeviceContactsAction`), allows editing matched voters (gated by `canEditSyncedContact`), and supports unlinking (`removeSyncedContactAction`) with `ConfirmModal`.
- **Store**: `store/actions/contactSync.ts`, `store/reducers/contactSync.ts`.

## 10. Team Management (`TeamModule/`)
- **Screens**:
  - `TeamModule/index.tsx` — Role-tabbed directory (`AC Leader`, `Sub Leader`, `Supporter`) with search, pull-to-refresh, and delete confirmation (`ConfirmModal`).
  - `TeamModule/OnboardTeamMemberScreen.tsx` — Create/onboard new team members with role selection and booth assignment (`BoothSelectorModal`).
  - `TeamModule/VolunteerDetailScreen.tsx` — Detailed view of a team member.
- **Subcomponents** (`TeamModule/components/`):
  - `TeamMemberCard`, `TeamEmptyState`, `TeamSkeleton`, `BoothSelectorModal`
  - `VolunteerDetailHeader`, `VolunteerTerritorySection`, `VolunteerReportingSection`, `VolunteerPermissionsSection`
- **Store**: `store/actions/team.ts`, `store/reducers/team.ts`.

## 11. Survey Points & Gamification (`SurveyPointsModule/`)
- **Screen**: `SurveyPointsModule/index.tsx`
- **Subcomponents**: `MyPointsTab`, `PointRulesTab`, `TeamPointsTab`, `SurveyPointsSkeleton`.
- **Features**:
  - Time-range filtering (`today`, `7d`, `30d`, `all`).
  - Breakdown of survey points across contact, political, demographic, and status updates (`fetchMySurveyScoreAction`).
  - Displays scoring rules and team leaderboard (`fetchTeamMemberSurveyScoreAction`) with member detail modal when the user has subordinate team members.
- **Store**: `store/actions/dashboard.ts` (`surveyScore` state).

## 12. Profile, Settings & Profile Switching (`ProfileModule/`)
- **Screens**:
  - `ProfileModule/index.tsx` — Profile header, contact info, jurisdiction details, language switcher (`en` / `hi` / `gu`), theme toggle, linked profile switcher, and logout (`ConfirmModal`).
  - `ProfileModule/SwitchProfileScreen.tsx` — Dedicated screen for switching between linked tenant/campaign profiles.
- **Subcomponents** (`ProfileModule/components/`): `ProfileHeaderCard`, `ProfileContactSection`, `ProfileJurisdictionSection`, `ProfileSettingsSection`, `ProfileSwitchSection`, `ProfileLogoutSection`, `ProfileSkeleton`.
- **Store**: `store/actions/auth.ts`, `store/reducers/auth.ts`.
