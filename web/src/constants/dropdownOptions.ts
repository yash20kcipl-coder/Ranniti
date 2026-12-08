import type { Option } from '@/components/common/FormInput';

export const GENDER_OPTIONS: Option[] = [
  { label: 'All Genders', value: '' },
  { label: 'Male', value: 'Male' },
  { label: 'Female', value: 'Female' },
  { label: 'Other', value: 'Other' },
];

export const FORM_GENDER_OPTIONS: Option[] = [
  { label: 'Male', value: 'Male' },
  { label: 'Female', value: 'Female' },
  { label: 'Other', value: 'Other' },
];

export const VOTER_TYPE_OPTIONS: Option[] = [
  { label: 'All Voter Types', value: '' },
  { label: 'Standard Voter', value: 'Voter' },
  { label: 'Neutral Voter', value: 'Neutral Voter' },
  { label: 'Non Voter', value: 'Non Voter' },
  { label: 'Student', value: 'Student' },
  { label: 'Senior Citizen', value: 'Senior' },
  { label: 'NRI Voter', value: 'NRI' },
  { label: 'VIP Voter', value: 'VIP' },
];

export const FORM_VOTER_TYPE_OPTIONS: Option[] = [
  { label: 'Standard Voter', value: 'Voter' },
  { label: 'Neutral Voter', value: 'Neutral Voter' },
  { label: 'Non Voter', value: 'Non Voter' },
  { label: 'Student', value: 'Student' },
  { label: 'Senior Citizen', value: 'Senior' },
  { label: 'NRI Voter', value: 'NRI' },
  { label: 'VIP Voter', value: 'VIP' },
];

export const USER_STATUS_OPTIONS: Option[] = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

export const STATUS_OPTIONS: Option[] = [
  { label: 'All Statuses', value: '' },
  { label: 'Active Voter', value: 'ACTIVE' },
  { label: 'Shifted', value: 'SHIFTED' },
  { label: 'Unverified', value: 'UNVERIFIED' },
  { label: 'Inactive', value: 'INACTIVE' },
  { label: 'Pending Verification', value: 'PENDING' },
];

export const IS_DEAD_OPTIONS: Option[] = [
  { label: 'All Statuses', value: '' },
  { label: 'Living Only', value: 'false' },
  { label: 'Deceased Only', value: 'true' },
];

export const AGE_GROUP_OPTIONS: Option[] = [
  { label: 'All Age Groups', value: '' },
  { label: '18 - 25 Years', value: '18-25' },
  { label: '26 - 35 Years (Young Adults)', value: '26-35' },
  { label: '36 - 50 Years (Middle Aged)', value: '36-50' },
  { label: '51 - 65 Years (Seniors)', value: '51-65' },
  { label: '65+ Years (Elderly)', value: '65-200' },
];

export const BLOOD_GROUP_OPTIONS: Option[] = [
  { label: 'Select Blood Group', value: '' },
  { label: 'A positive (A+)', value: 'A+' },
  { label: 'A negative (A-)', value: 'A-' },
  { label: 'B positive (B+)', value: 'B+' },
  { label: 'B negative (B-)', value: 'B-' },
  { label: 'O positive (O+)', value: 'O+' },
  { label: 'O negative (O-)', value: 'O-' },
  { label: 'AB positive (AB+)', value: 'AB+' },
  { label: 'AB negative (AB-)', value: 'AB-' },
];

export const CASTE_CATEGORY_OPTIONS: Option[] = [
  { label: 'All Categories', value: '' },
  { label: 'General', value: 'General' },
  { label: 'OBC', value: 'OBC' },
  { label: 'SC', value: 'SC' },
  { label: 'ST', value: 'ST' },
  { label: 'Other', value: 'Other' },
];

export const FORM_CASTE_CATEGORY_OPTIONS: Option[] = [
  { label: 'General', value: 'General' },
  { label: 'OBC', value: 'OBC' },
  { label: 'SC', value: 'SC' },
  { label: 'ST', value: 'ST' },
  { label: 'Other', value: 'Other' },
];

export const USER_ROLE_OPTIONS: Option[] = [
  { label: 'All Roles', value: '' },
  { label: 'Super Admin', value: 'super_admin' },
  { label: 'Tenant', value: 'tenant' },
];

export const LEADER_CREATABLE_ROLE_OPTIONS: Option[] = [
  { label: 'Assembly Leader', value: 'leader' },
  { label: 'Sub-Leader', value: 'sub_leader' },
];

export const SUB_LEADER_CREATABLE_ROLE_OPTIONS: Option[] = [
  { label: 'Volunteer', value: 'supporter' },
];

export const VOLUNTEER_ROLE_OPTIONS: Option[] = [
  { label: 'All Roles', value: '' },
  { label: 'PC Leader', value: 'pc_leader' },
  { label: 'AC Leader', value: 'ac_leader' },
  { label: 'Sub-Leader', value: 'sub_leader' },
  { label: 'Volunteer', value: 'supporter' },
];

export const FORM_VOLUNTEER_ROLE_OPTIONS: Option[] = [
  { label: 'PC Leader', value: 'pc_leader' },
  { label: 'AC Leader', value: 'ac_leader' },
  { label: 'Sub-Leader', value: 'sub_leader' },
  { label: 'Volunteer', value: 'supporter' },
];

export const FORM_ROLE_CATEGORY_OPTIONS: Option[] = [
  { label: 'Campaign Staff', value: 'tenant_user' },
  { label: 'Campaign Manager', value: 'campaign_manager' },
  { label: 'Data Operator', value: 'data_operator' },
  { label: 'Election Coordinator', value: 'election_coordinator' },
  { label: 'PC Leader', value: 'pc_leader' },
  { label: 'AC Leader', value: 'ac_leader' },
  { label: 'Sub-Leader', value: 'sub_leader' },
  { label: 'Volunteer', value: 'supporter' },
];

export const SUBORDINATE_ROLE_DELEGATION_OPTIONS = [
  { key: 'ac_leader', label: 'AC Leader', desc: 'Can manage assembly operations and subordinates' },
  { key: 'sub_leader', label: 'Sub-Leader', desc: 'Can manage ward clusters and booth volunteers' },
  { key: 'supporter', label: 'Volunteer', desc: 'Can perform ground surveys and booth voter lookups' },
];

export const RELATION_OPTIONS: Option[] = [
  { label: 'All Relations', value: '' },
  { label: 'Father', value: 'Father' },
  { label: 'Husband', value: 'Husband' },
  { label: 'Mother', value: 'Mother' },
  { label: 'Other', value: 'Other' },
];

export const FORM_RELATION_OPTIONS: Option[] = [
  { label: 'Select Relation', value: '' },
  { label: 'Father', value: 'Father' },
  { label: 'Husband', value: 'Husband' },
  { label: 'Mother', value: 'Mother' },
  { label: 'Other', value: 'Other' },
];

export const ELECTION_TYPE_OPTIONS: Option[] = [
  { label: 'All Election Types', value: '' },
  { label: 'Assembly (Vidhan Sabha)', value: 'ASSEMBLY' },
  { label: 'Parliamentary (Lok Sabha)', value: 'PARLIAMENTARY' },
  { label: 'Municipal Corporation', value: 'MUNICIPAL_CORP' },
  { label: 'Zilla Parishad', value: 'ZILLA_PARISHAD' },
  { label: 'Panchayat Samiti', value: 'PANCHAYAT_SAMITI' },
  { label: 'Gram Panchayat', value: 'GRAM_PANCHAYAT' },
  { label: 'Other Election', value: 'OTHER' },
];

export const FORM_ELECTION_TYPE_OPTIONS: Option[] = [
  { label: 'Assembly (Vidhan Sabha)', value: 'ASSEMBLY' },
  { label: 'Parliamentary (Lok Sabha)', value: 'PARLIAMENTARY' },
  { label: 'Municipal Corporation', value: 'MUNICIPAL_CORP' },
  { label: 'Zilla Parishad', value: 'ZILLA_PARISHAD' },
  { label: 'Panchayat Samiti', value: 'PANCHAYAT_SAMITI' },
  { label: 'Gram Panchayat', value: 'GRAM_PANCHAYAT' },
  { label: 'Other Election', value: 'OTHER' },
];

export const ELECTION_STATUS_OPTIONS: Option[] = [
  { label: 'All Statuses', value: '' },
  { label: 'Upcoming', value: 'UPCOMING' },
  { label: 'Active Campaign', value: 'ACTIVE' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Archived', value: 'ARCHIVED' },
];

export const FORM_ELECTION_STATUS_OPTIONS: Option[] = [
  { label: 'Upcoming', value: 'UPCOMING' },
  { label: 'Active Campaign', value: 'ACTIVE' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Archived', value: 'ARCHIVED' },
];

export const VOTED_FILTER_OPTIONS: Option[] = [
  { label: 'All Voters (Turnout)', value: '' },
  { label: 'Voted', value: 'true' },
  { label: 'Not Voted', value: 'false' },
];

export const MOBILE_ACCESS_FILTER_OPTIONS: Option[] = [
  { label: 'All App Access', value: '' },
  { label: 'App Enabled', value: 'true' },
  { label: 'No App Access', value: 'false' },
];

export const VOTER_TAG_OPTIONS: Option[] = [
  { label: 'Booth Team', value: 'booth_team' },
  { label: 'Village Leader', value: 'village_leader' },
];

export const VOTER_TAG_FILTER_OPTIONS: Option[] = [
  { label: 'All Tags', value: '' },
  { label: 'Booth Team', value: 'booth_team' },
  { label: 'Village Leader', value: 'village_leader' },
];

export const VOTER_TAG_REPORT_FILTER_OPTIONS: Option[] = [
  { label: 'All Tagged Voters', value: '' },
  { label: 'Booth Team', value: 'booth_team' },
  { label: 'Village Leader', value: 'village_leader' },
  { label: 'Both Tags', value: 'both' },
];

export const MIGRATED_DESTINATION_FILTER_OPTIONS: Option[] = [
  { label: 'All Shifted', value: '' },
  { label: 'With Destination', value: 'true' },
  { label: 'Destination Missing', value: 'false' },
];

export const INFLUENCER_SOURCE_FILTER_OPTIONS: Option[] = [
  { label: 'All Influencers', value: 'all' },
  { label: 'Social Influencer', value: 'social' },
  { label: 'External Influencer', value: 'external' },
  { label: 'Family Influencer', value: 'family' },
];



