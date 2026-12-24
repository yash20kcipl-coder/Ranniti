import { useState, useRef, type ReactNode } from 'react';
import { formatRoleLabel } from '@/utils/roleLabel';
import { createPortal } from 'react-dom';
import {
  MapPin,
  Users,
  Vote,
  Crown,
  Sparkles,
  Star,
  UserX,
  UserCheck,
  AlertTriangle,
  Phone,
  Globe,
  Tag,
  ArrowRightLeft,
} from 'lucide-react';
import {
  GENDER_OPTIONS,
  AGE_GROUP_OPTIONS,
  STATUS_OPTIONS,
  IS_DEAD_OPTIONS,
  VOTER_TYPE_OPTIONS,
  VOTER_TAG_FILTER_OPTIONS,
  VOTER_TAG_OPTIONS,
} from '@/constants/dropdownOptions';
import { BoothTeamIcon, VillageLeaderIcon, VoterTagIcon } from '../VoterTagIcons';
import { formatPhoneNumber } from '@/utils/phoneUtils';
import { SafeImage } from '@/components/common/SafeImage';
import type { Column } from '@/components/common/DataTable';
import type { FilterField, FilterPreset, Option } from '@/components/common/FilterBar';

export interface VoterFilterState {
  filterParams: Record<string, string>;
  setFilter: (key: any, val: any) => void;
  onAcChange?: (newAcId: string) => void;
  onBoothChange?: (newBoothId: string) => void;
  onAcDraftChange?: (newAcId: string) => void;
  onBoothDraftChange?: (newBoothId: string) => void;
  onBoothSearch?: (query: string, acId?: string) => Promise<Option[]>;
}

export function formatBoothOption(b: any): Option {
  const label = `${b.boothNumber ? `Booth #${b.boothNumber} - ` : ''}${b.name}`;
  const subtitleParts = [b.acName, b.pcName].filter(Boolean);
  return {
    label,
    value: String(b.id),
    ...(subtitleParts.length > 0 ? { subtitle: subtitleParts.join(' • ') } : {}),
  };
}

export interface VoterFilterMasterData {
  states?: any[];
  districts?: any[];
  pcs?: any[];
  acs?: any[];
  booths?: any[];
  isBoothsLoading?: boolean;
  religions?: any[];
  castes?: any[];
  parties?: any[];
  familyInfluencers?: any[];
  socialInfluencers?: any[];
}

export function getVoterMasterOptions(masters: VoterFilterMasterData) {
  const { states = [], religions = [], castes = [], parties = [] } = masters;

  const stateOptions: Option[] = [
    { label: 'All States', value: '' },
    ...states.map((s: any) => ({ label: s.name || s.stateName, value: String(s.id) })),
  ];

  const religionOptions: Option[] = [
    { label: 'All Religions', value: '' },
    ...religions.map((r: any) => ({ label: r.name, value: String(r.id) })),
  ];

  const casteOptions: Option[] = [
    { label: 'All Castes', value: '' },
    ...castes.map((c: any) => ({ label: `${c.name} (${c.category})`, value: String(c.id) })),
  ];

  const partyOptions: Option[] = [
    { label: 'All Political Parties', value: '' },
    ...parties.map((p: any) => ({ label: `${p.abbreviation || p.name}`, value: String(p.id) })),
  ];

  return { stateOptions, religionOptions, casteOptions, partyOptions };
}

export interface VoterFilterFieldsOptions {
  isTenant?: boolean;
}

export function buildVoterFilterFields(
  state: VoterFilterState,
  masters: VoterFilterMasterData,
  options?: VoterFilterFieldsOptions
): FilterField[] {
  const isTenant = !!options?.isTenant;
  const { stateOptions, religionOptions, casteOptions, partyOptions } = getVoterMasterOptions(masters);
  const {
    districts = [],
    pcs = [],
    acs = [],
    booths = [],
    isBoothsLoading = false,
    familyInfluencers = [],
    socialInfluencers = [],
  } = masters;

  const { filterParams, setFilter } = state;
  const {
    stateId, districtId, pcId, acId, boothId,
    gender, ageGroup, religionId, casteId,
    status, isDead, voterType, partyId,
    familyInfluencerId, socialInfluencerId,
    influencerRole, influencerStatus, isVolunteer, tags,
  } = filterParams;

  // --- Location & Booth Category Fields ---
  const locationFields: FilterField[] = [];

  if (!isTenant) {
    locationFields.push(
      {
        key: 'stateId',
        label: 'State',
        category: 'Location & Booth',
        categoryIcon: <MapPin className="w-4 h-4" />,
        gridSpan: 1,
        value: stateId,
        onChange: (val: string) => {
          setFilter('stateId', val);
          setFilter('districtId', '');
          setFilter('pcId', '');
          if (state.onAcChange) {
            state.onAcChange('');
          } else {
            setFilter('acId', '');
            setFilter('boothId', '');
          }
        },
        onDraftChange: (val: string, setDraftValues: any) => {
          setDraftValues((prev: any) => ({
            ...prev,
            stateId: val,
            districtId: '',
            pcId: '',
            acId: '',
            boothId: '',
            familyInfluencerId: '',
            socialInfluencerId: '',
          }));
          if (state.onAcDraftChange) {
            state.onAcDraftChange('');
          }
        },
        options: stateOptions,
        isPrimary: false,
      },
      {
        key: 'districtId',
        label: 'District',
        category: 'Location & Booth',
        categoryIcon: <MapPin className="w-4 h-4" />,
        gridSpan: 1,
        value: districtId,
        onChange: (val: string) => {
          setFilter('districtId', val);
          setFilter('pcId', '');
          if (state.onAcChange) {
            state.onAcChange('');
          } else {
            setFilter('acId', '');
            setFilter('boothId', '');
          }
        },
        onDraftChange: (val: string, setDraftValues: any) => {
          setDraftValues((prev: any) => ({
            ...prev,
            districtId: val,
            pcId: '',
            acId: '',
            boothId: '',
            familyInfluencerId: '',
            socialInfluencerId: '',
          }));
          if (state.onAcDraftChange) {
            state.onAcDraftChange('');
          }
        },
        options: (draft: Record<string, any>) => {
          const curState = draft.stateId !== undefined ? draft.stateId : stateId;
          return [
            { label: 'All Districts', value: '' },
            ...districts
              .filter((d: any) => !curState || String(d.stateId) === curState)
              .map((d: any) => ({ label: d.name || d.districtName, value: String(d.id) })),
          ];
        },
        isPrimary: false,
      },
      {
        key: 'pcId',
        label: 'Parliamentary Constituency (PC)',
        category: 'Location & Booth',
        categoryIcon: <MapPin className="w-4 h-4" />,
        gridSpan: 1,
        value: pcId,
        onChange: (val: string) => {
          setFilter('pcId', val);
          if (state.onAcChange) {
            state.onAcChange('');
          } else {
            setFilter('acId', '');
            setFilter('boothId', '');
          }
        },
        onDraftChange: (val: string, setDraftValues: any) => {
          setDraftValues((prev: any) => ({
            ...prev,
            pcId: val,
            acId: '',
            boothId: '',
            familyInfluencerId: '',
            socialInfluencerId: '',
          }));
          if (state.onAcDraftChange) {
            state.onAcDraftChange('');
          }
        },
        options: (draft: Record<string, any>) => {
          const curDistrict = draft.districtId !== undefined ? draft.districtId : districtId;
          const curState = draft.stateId !== undefined ? draft.stateId : stateId;
          const districtPcIds = curDistrict
            ? new Set(
              acs
                .filter((a: any) => String(a.districtId) === curDistrict && a.pcId)
                .map((a: any) => String(a.pcId))
            )
            : null;
          return [
            { label: 'All PCs', value: '' },
            ...pcs
              .filter(
                (p: any) =>
                  (!curState || String(p.stateId) === curState) &&
                  (!curDistrict ||
                    (p.districtId ? String(p.districtId) === curDistrict : districtPcIds?.has(String(p.id))))
              )
              .map((p: any) => ({ label: p.name || p.pcName, value: String(p.id) })),
          ];
        },
        isPrimary: false,
      }
    );
  }

  // Assembly Constituency (AC)
  locationFields.push({
    key: 'acId',
    label: 'Assembly Constituency (AC)',
    category: 'Location & Booth',
    categoryIcon: <MapPin className="w-4 h-4" />,
    gridSpan: 1,
    value: acId || (acs.length === 1 ? String(acs[0].id) : ''),
    excludeFromCount: isTenant && acs.length === 1,
    onChange: (val: string) => {
      if (state.onAcChange) {
        state.onAcChange(val);
      } else {
        setFilter('acId', val);
        setFilter('boothId', '');
      }
    },
    onDraftChange: (val: string, setDraftValues: any) => {
      setDraftValues((prev: any) => ({
        ...prev,
        acId: val,
        boothId: '',
        familyInfluencerId: '',
        socialInfluencerId: '',
      }));
      if (state.onAcDraftChange) {
        state.onAcDraftChange(val);
      }
    },
    onDraftRevert: () => {
      if (state.onAcDraftChange) {
        state.onAcDraftChange(acId || (acs.length === 1 ? String(acs[0].id) : ''));
      }
    },
    options: (draft: Record<string, any>) => {
      if (isTenant) {
        if (acs.length === 1) {
          return acs.map((a: any) => ({ label: a.name || a.acName, value: String(a.id) }));
        }
        return [
          { label: 'All ACs', value: '' },
          ...acs.map((a: any) => ({ label: a.name || a.acName, value: String(a.id) })),
        ];
      }
      const curPc = draft.pcId !== undefined ? draft.pcId : pcId;
      const curDistrict = draft.districtId !== undefined ? draft.districtId : districtId;
      const filteredAcs = acs
        .filter(
          (a: any) =>
            (!curPc || String(a.pcId) === curPc) &&
            (!curDistrict || String(a.districtId) === curDistrict)
        )
        .map((a: any) => ({ label: a.name || a.acName, value: String(a.id) }));

      if (filteredAcs.length === 1) {
        return filteredAcs;
      }
      return [
        { label: 'All ACs', value: '' },
        ...filteredAcs,
      ];
    },
    // Kept inside filter drawer; only Polling Booth is shown inline on the bar
    isPrimary: false,
  });

  // Polling Booth
  locationFields.push({
    key: 'boothId',
    label: 'Polling Booth',
    category: 'Location & Booth',
    categoryIcon: <MapPin className="w-4 h-4" />,
    gridSpan: isTenant ? 1 : 2,
    value: boothId,
    disabled: () => isBoothsLoading && booths.length === 0,
    placeholder: (draft: Record<string, any>) => {
      if (isBoothsLoading && booths.length === 0) return 'Loading booths...';
      const curAc = draft.acId !== undefined ? draft.acId : acId;
      return curAc ? 'All Booths in AC' : 'All Polling Booths';
    },
    helperText: () => {
      if (isBoothsLoading && booths.length === 0) return 'Loading booths...';
      return undefined;
    },
    onChange: (val: string) => {
      if (state.onBoothChange) {
        state.onBoothChange(val);
      } else {
        setFilter('boothId', val);
      }
    },
    onDraftChange: (val: string, setDraftValues: any) => {
      setDraftValues((prev: any) => ({
        ...prev,
        boothId: val,
        familyInfluencerId: '',
        socialInfluencerId: '',
      }));
      if (state.onBoothDraftChange) {
        state.onBoothDraftChange(val);
      }
    },
    onDraftRevert: () => {
      if (state.onBoothDraftChange) {
        state.onBoothDraftChange(boothId || '');
      }
    },
    onOptionSearch: state.onBoothSearch
      ? async (query: string, currentValues: Record<string, any>) => {
        const curAc = currentValues.acId !== undefined ? currentValues.acId : acId;
        return state.onBoothSearch!(query, curAc || undefined);
      }
      : undefined,
    options: (draft: Record<string, any>) => {
      const curAc = draft.acId !== undefined ? draft.acId : acId;
      if (isBoothsLoading && booths.length === 0) {
        return [{ label: 'Loading booths...', value: '' }];
      }
      const filteredBooths = curAc
        ? booths.filter((b: any) => !b.acId || String(b.acId) === curAc)
        : booths;
      return [
        { label: curAc ? 'All Booths in AC' : 'All Polling Booths', value: '' },
        ...filteredBooths.map(formatBoothOption),
      ];
    },
    isPrimary: true,
  });

  return [
    ...locationFields,

    // --- Demographics Category ---
    {
      key: 'gender',
      label: 'Gender',
      category: 'Demographics',
      categoryIcon: <Users className="w-4 h-4" />,
      type: 'pills',
      gridSpan: 2,
      value: gender,
      onChange: (val: string) => setFilter('gender', val),
      options: GENDER_OPTIONS,
      isPrimary: false,
    },
    {
      key: 'ageGroup',
      label: 'Age Group Range',
      category: 'Demographics',
      categoryIcon: <Users className="w-4 h-4" />,
      gridSpan: 1,
      value: ageGroup,
      onChange: (val: string) => setFilter('ageGroup', val),
      options: AGE_GROUP_OPTIONS,
      isPrimary: false,
    },
    {
      key: 'religionId',
      label: 'Religion',
      category: 'Demographics',
      categoryIcon: <Users className="w-4 h-4" />,
      gridSpan: 1,
      value: religionId,
      onChange: (val: string) => setFilter('religionId', val),
      options: religionOptions,
      isPrimary: false,
    },
    {
      key: 'casteId',
      label: 'Caste & Category',
      category: 'Demographics',
      categoryIcon: <Users className="w-4 h-4" />,
      gridSpan: 2,
      value: casteId,
      onChange: (val: string) => setFilter('casteId', val),
      options: casteOptions,
      isPrimary: false,
    },

    // --- Political & Status Category ---
    {
      key: 'status',
      label: 'Voter Status',
      category: 'Political & Status',
      categoryIcon: <Vote className="w-4 h-4" />,
      type: 'pills',
      gridSpan: 2,
      value: status,
      onChange: (val: string) => setFilter('status', val),
      options: STATUS_OPTIONS,
      isPrimary: false,
    },
    {
      key: 'isDead',
      label: 'Deceased Filter',
      category: 'Political & Status',
      categoryIcon: <Vote className="w-4 h-4" />,
      type: 'pills',
      gridSpan: 2,
      value: isDead,
      onChange: (val: string) => setFilter('isDead', val),
      options: IS_DEAD_OPTIONS,
      isPrimary: false,
    },
    {
      key: 'voterType',
      label: 'Voter Category',
      category: 'Political & Status',
      categoryIcon: <Vote className="w-4 h-4" />,
      gridSpan: 1,
      value: voterType,
      onChange: (val: string) => setFilter('voterType', val),
      options: VOTER_TYPE_OPTIONS,
      isPrimary: false,
    },
    {
      key: 'partyId',
      label: 'Party Affiliation',
      category: 'Political & Status',
      categoryIcon: <Vote className="w-4 h-4" />,
      gridSpan: 1,
      value: partyId,
      onChange: (val: string) => setFilter('partyId', val),
      options: partyOptions,
      isPrimary: false,
    },

    // --- Influencer Network Category ---
    {
      key: 'influencerNotice',
      label:
        'Polling Booth Required: Select a Polling Booth in "Location & Booth" above to enable specific leader selection.',
      type: 'notice' as const,
      category: 'Influencer Network',
      categoryIcon: <Crown className="w-4 h-4 text-purple-400" />,
      value: '',
      onChange: () => { },
      hidden: (draft: Record<string, any>) => !!(draft.boothId !== undefined ? draft.boothId : boothId),
    },
    {
      key: 'familyInfluencerId',
      label: 'Linked Family Head',
      category: 'Influencer Network',
      categoryIcon: <Crown className="w-4 h-4 text-purple-400" />,
      gridSpan: 1,
      value: familyInfluencerId,
      onChange: (val: string) => setFilter('familyInfluencerId', val),
      options: (draft: Record<string, any>) => {
        const curBooth = draft.boothId !== undefined ? draft.boothId : boothId;
        return [
          { label: curBooth ? 'All Family Heads in Booth' : 'Select booth first...', value: '' },
          ...familyInfluencers.map((inf: any) => {
            const fullName =
              [inf.engFirstName, inf.engMiddleName, inf.engSurname].filter(Boolean).join(' ') ||
              inf.engName ||
              inf.name;
            return {
              label: `${fullName} (${inf.epicNo})`,
              value: String(inf.id),
            };
          }),
        ];
      },
      placeholder: boothId ? 'All Family Heads in Booth' : 'Select booth first...',
      disabled: (draft: Record<string, any>) => !(draft.boothId !== undefined ? draft.boothId : boothId),
      helperText: (draft: Record<string, any>) =>
        !(draft.boothId !== undefined ? draft.boothId : boothId) ? 'Select Polling Booth to enable' : undefined,
      isPrimary: false,
    },
    {
      key: 'socialInfluencerId',
      label: 'Linked Social Leader',
      category: 'Influencer Network',
      categoryIcon: <Sparkles className="w-4 h-4 text-amber-400" />,
      gridSpan: 1,
      value: socialInfluencerId,
      onChange: (val: string) => setFilter('socialInfluencerId', val),
      options: (draft: Record<string, any>) => {
        const curBooth = draft.boothId !== undefined ? draft.boothId : boothId;
        return [
          { label: curBooth ? 'All Social Leaders in Booth' : 'Select booth first...', value: '' },
          ...socialInfluencers.map((inf: any) => {
            const fullName =
              [inf.engFirstName, inf.engMiddleName, inf.engSurname].filter(Boolean).join(' ') ||
              inf.engName ||
              inf.name;
            return {
              label: `${fullName} (${inf.epicNo})`,
              value: String(inf.id),
            };
          }),
        ];
      },
      placeholder: boothId ? 'All Social Leaders in Booth' : 'Select booth first...',
      disabled: (draft: Record<string, any>) => !(draft.boothId !== undefined ? draft.boothId : boothId),
      helperText: (draft: Record<string, any>) =>
        !(draft.boothId !== undefined ? draft.boothId : boothId) ? 'Select Polling Booth to enable' : undefined,
      isPrimary: false,
    },
    {
      key: 'influencerRole',
      label: 'Voter Leadership Role',
      category: 'Influencer Network',
      categoryIcon: <Crown className="w-4 h-4 text-purple-400" />,
      type: 'pills',
      gridSpan: 2,
      value: influencerRole,
      onChange: (val: string) => {
        setFilter('influencerRole', val);
        if (val === 'family') {
          setFilter('isFamilyInfluencer', 'true');
          setFilter('socialInfluencerScope', '');
        } else if (val === 'social') {
          setFilter('isFamilyInfluencer', '');
          setFilter('socialInfluencerScope', 'any');
        } else {
          setFilter('isFamilyInfluencer', '');
          setFilter('socialInfluencerScope', '');
        }
      },
      options: [
        { label: 'All Voters', value: '' },
        { label: '👑 Family Heads', value: 'family' },
        { label: '✨ Social Leaders', value: 'social' },
        { label: '🌟 Both (Family & Social)', value: 'both' },
        { label: '🤝 Any Influencer', value: 'any' },
      ],
      isPrimary: false,
    },
    ...(isTenant
      ? [
        {
          key: 'isVolunteer',
          label: 'Volunteer Link',
          category: 'Influencer Network',
          categoryIcon: <UserCheck className="w-4 h-4 text-emerald-500" />,
          type: 'pills' as const,
          gridSpan: 2 as const,
          value: isVolunteer || '',
          onChange: (val: string) => setFilter('isVolunteer', val),
          options: [
            { label: 'All Voters', value: '' },
            { label: '🙋 Volunteers Only', value: 'true' },
            { label: 'Non-Volunteers', value: 'false' },
          ],
          isPrimary: false,
        },
      ]
      : []),
    {
      key: 'tags',
      label: 'Voter Tags',
      category: 'Influencer Network',
      categoryIcon: <Tag className="w-4 h-4 text-emerald-500" />,
      type: 'pills',
      gridSpan: 2,
      value: tags || '',
      onChange: (val: string) => setFilter('tags', val),
      options: VOTER_TAG_FILTER_OPTIONS,
      isPrimary: false,
    },
    {
      key: 'influencerStatus',
      label: 'Network Connection Status',
      category: 'Influencer Network',
      categoryIcon: <Star className="w-4 h-4 text-indigo-400" />,
      type: 'pills',
      gridSpan: 2,
      value: influencerStatus,
      onChange: (val: string) => setFilter('influencerStatus', val),
      options: [
        { label: 'All Voters', value: '' },
        { label: '🔗 Linked to Leader', value: 'assigned' },
        { label: '⚪ Unassigned / Standalone', value: 'unassigned' },
      ],
      isPrimary: false,
    },
  ];
}

export function buildVoterFilterPresets(state: VoterFilterState): FilterPreset[] {
  const { filterParams, setFilter } = state;
  const { gender, influencerRole, isFamilyInfluencer, socialInfluencerScope, isVolunteer, isDead, ageGroup, tags } = filterParams;

  return [
    {
      label: 'Male Voters',
      icon: <Users className="w-3.5 h-3.5" />,
      active: gender === 'Male',
      apply: () => setFilter('gender', gender === 'Male' ? '' : 'Male'),
      isActiveDraft: (draft) => draft.gender === 'Male',
      applyDraft: (draft) => ({ ...draft, gender: draft.gender === 'Male' ? '' : 'Male' }),
    },
    {
      label: 'Female Voters',
      icon: <Users className="w-3.5 h-3.5" />,
      active: gender === 'Female',
      apply: () => setFilter('gender', gender === 'Female' ? '' : 'Female'),
      isActiveDraft: (draft) => draft.gender === 'Female',
      applyDraft: (draft) => ({ ...draft, gender: draft.gender === 'Female' ? '' : 'Female' }),
    },
    {
      label: 'Family Influencers',
      icon: <Crown className="w-3.5 h-3.5 text-purple-400" />,
      active: influencerRole === 'family' || isFamilyInfluencer === 'true',
      apply: () => {
        const next = influencerRole === 'family' || isFamilyInfluencer === 'true' ? '' : 'family';
        setFilter('influencerRole', next);
        setFilter('isFamilyInfluencer', next ? 'true' : '');
        setFilter('socialInfluencerScope', '');
      },
      isActiveDraft: (draft) => draft.influencerRole === 'family' || draft.isFamilyInfluencer === 'true',
      applyDraft: (draft) => {
        const isAct = draft.influencerRole === 'family' || draft.isFamilyInfluencer === 'true';
        return {
          ...draft,
          influencerRole: isAct ? '' : 'family',
          isFamilyInfluencer: isAct ? '' : 'true',
          socialInfluencerScope: '',
        };
      },
    },
    {
      label: 'Social Influencers',
      icon: <Sparkles className="w-3.5 h-3.5 text-amber-400" />,
      active: influencerRole === 'social' || socialInfluencerScope === 'any' || socialInfluencerScope === 'booth' || socialInfluencerScope === 'ac',
      apply: () => {
        const isAct = influencerRole === 'social' || Boolean(socialInfluencerScope);
        const next = isAct ? '' : 'social';
        setFilter('influencerRole', next);
        setFilter('isFamilyInfluencer', '');
        setFilter('socialInfluencerScope', next ? 'any' : '');
      },
      isActiveDraft: (draft) => draft.influencerRole === 'social' || Boolean(draft.socialInfluencerScope),
      applyDraft: (draft) => {
        const isAct = draft.influencerRole === 'social' || Boolean(draft.socialInfluencerScope);
        return {
          ...draft,
          influencerRole: isAct ? '' : 'social',
          isFamilyInfluencer: '',
          socialInfluencerScope: isAct ? '' : 'any',
        };
      },
    },
    {
      label: 'Both Influencers',
      icon: <Star className="w-3.5 h-3.5 text-fuchsia-500" />,
      active: influencerRole === 'both',
      apply: () => {
        const next = influencerRole === 'both' ? '' : 'both';
        setFilter('influencerRole', next);
        setFilter('isFamilyInfluencer', '');
        setFilter('socialInfluencerScope', '');
      },
      isActiveDraft: (draft) => draft.influencerRole === 'both',
      applyDraft: (draft) => {
        const isAct = draft.influencerRole === 'both';
        return {
          ...draft,
          influencerRole: isAct ? '' : 'both',
          isFamilyInfluencer: '',
          socialInfluencerScope: '',
        };
      },
    },
    {
      label: 'Volunteers',
      icon: <UserCheck className="w-3.5 h-3.5 text-emerald-500" />,
      active: isVolunteer === 'true',
      apply: () => setFilter('isVolunteer', isVolunteer === 'true' ? '' : 'true'),
      isActiveDraft: (draft) => draft.isVolunteer === 'true',
      applyDraft: (draft) => ({ ...draft, isVolunteer: draft.isVolunteer === 'true' ? '' : 'true' }),
    },
    {
      label: 'Booth Team',
      icon: <BoothTeamIcon size={14} className="text-emerald-500" />,
      active: tags === 'booth_team',
      apply: () => setFilter('tags', tags === 'booth_team' ? '' : 'booth_team'),
      isActiveDraft: (draft) => draft.tags === 'booth_team',
      applyDraft: (draft) => ({ ...draft, tags: draft.tags === 'booth_team' ? '' : 'booth_team' }),
    },
    {
      label: 'Village Leader',
      icon: <VillageLeaderIcon size={14} className="text-sky-500" />,
      active: tags === 'village_leader',
      apply: () => setFilter('tags', tags === 'village_leader' ? '' : 'village_leader'),
      isActiveDraft: (draft) => draft.tags === 'village_leader',
      applyDraft: (draft) => ({ ...draft, tags: draft.tags === 'village_leader' ? '' : 'village_leader' }),
    },
    {
      label: 'AC-Wise Social',
      icon: <Globe className="w-3.5 h-3.5 text-indigo-500" />,
      active: socialInfluencerScope === 'ac',
      apply: () => {
        const next = socialInfluencerScope === 'ac' ? '' : 'ac';
        setFilter('socialInfluencerScope', next);
        setFilter('influencerRole', next ? 'social' : '');
        setFilter('isFamilyInfluencer', '');
      },
      isActiveDraft: (draft) => draft.socialInfluencerScope === 'ac',
      applyDraft: (draft) => {
        const isAct = draft.socialInfluencerScope === 'ac';
        return {
          ...draft,
          socialInfluencerScope: isAct ? '' : 'ac',
          influencerRole: isAct ? '' : 'social',
          isFamilyInfluencer: '',
        };
      },
    },
    {
      label: 'Deceased Only',
      icon: <UserX className="w-3.5 h-3.5" />,
      active: isDead === 'true',
      apply: () => setFilter('isDead', isDead === 'true' ? '' : 'true'),
      isActiveDraft: (draft) => draft.isDead === 'true',
      applyDraft: (draft) => ({ ...draft, isDead: draft.isDead === 'true' ? '' : 'true' }),
    },
    {
      label: 'First-Time (18-25)',
      icon: <Sparkles className="w-3.5 h-3.5" />,
      active: ageGroup === '18-25',
      apply: () => setFilter('ageGroup', ageGroup === '18-25' ? '' : '18-25'),
      isActiveDraft: (draft) => draft.ageGroup === '18-25',
      applyDraft: (draft) => ({ ...draft, ageGroup: draft.ageGroup === '18-25' ? '' : '18-25' }),
    },
  ];
}

// ─── Custom Voter Role & Influencer SVG Icons ─────────────────────────────────
export const FamilyInfluencerIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 10.5L12 3l9 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5.5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M8.5 16.5l1-4.5 2.5 2 2.5-2 1 4.5H8.5z" fill="currentColor" />
  </svg>
);

export const SocialInfluencerIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M18 8.5a4 4 0 0 1 0 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M4 10.5v3a1.5 1.5 0 0 0 1.5 1.5H8l6 3.5V5.5L8 9H5.5A1.5 1.5 0 0 0 4 10.5z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const BothInfluencerIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 14l2-7 4 3.5L12 5l2 5.5L18 7l2 7H4z" fill="#7C3AED" fillOpacity="0.25" stroke="#7C3AED" strokeWidth="2" strokeLinejoin="round" />
    <path d="M5 17.5h14" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const VolunteerShieldIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2.5l7 3v5.5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V5.5l7-3z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
    <path d="M8.8 12.2l2.2 2.2 4.4-4.6" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ─── Epic Cell Component with Instant Copy ──────────────────────────────────
const EpicCell: React.FC<{ epicNo?: string; isDead?: boolean }> = ({ epicNo, isDead }) => {

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!epicNo) return;
    try {
      navigator.clipboard?.writeText(epicNo);
    } catch {
      // Ignore clipboard write failures
    }
  };

  if (!epicNo) {
    return <span className="text-slate-400 dark:text-slate-600 font-mono text-xs">—</span>;
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <div
        onClick={handleCopy}
        className="group/epic inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-50/90 hover:bg-indigo-50/80 dark:bg-slate-800/80 dark:hover:bg-indigo-950/50 text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 font-mono text-[10px] font-semibold border-[0.5px] border-slate-200/70 dark:border-slate-700/60 hover:border-indigo-300 dark:hover:border-indigo-700/80 transition-all cursor-pointer select-all shadow-2xs"
        title="Click to copy EPIC"
      >
        <span className="tracking-wide">{epicNo}</span>
      </div>
      {isDead && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-xs bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-bold text-[8.5px] border border-rose-300/80 dark:border-rose-800 uppercase tracking-wider font-mono">
          <AlertTriangle size={8} /> DECEASED
        </span>
      )}
    </div>
  );
};

const getVolunteerTypeMeta = (role?: string | null, roleName?: string | null) => {
  const normalizedRole = String(role || '').trim().toLowerCase();
  const displayLabel = formatRoleLabel(role, roleName);

  switch (normalizedRole) {
    case 'pc_leader':
      return {
        label: displayLabel || 'PC Leader',
        badgeClass:
          'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/60',
      };
    case 'ac_leader':
      return {
        label: displayLabel || 'Leader',
        badgeClass:
          'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60',
      };
    case 'sub_leader':
      return {
        label: displayLabel || 'Sub-Leader',
        badgeClass:
          'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60',
      };
    case 'supporter':
      return {
        label: displayLabel || 'Booth Supporter',
        badgeClass:
          'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60',
      };
    default:
      return {
        label: displayLabel || 'Volunteer',
        badgeClass:
          'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60',
      };
  }
};

const RoleIconWithTooltip = ({
  label,
  subText,
  className,
  children,
}: {
  label: string;
  subText?: string;
  className: string;
  children: ReactNode;
}) => {
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const ref = useRef<HTMLSpanElement | null>(null);

  const handleMouseEnter = () => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setCoords({
      top: rect.top - 8,
      left: rect.left + rect.width / 2,
    });
  };

  return (
    <span
      ref={ref}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setCoords(null)}
      className={`${className} cursor-default`}
    >
      {children}
      {coords &&
        createPortal(
          <div
            style={{ top: coords.top, left: coords.left }}
            className="fixed -translate-x-1/2 -translate-y-full z-[9999] pointer-events-none px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white shadow-lg border border-slate-700/80 whitespace-nowrap flex flex-col items-center gap-0.5"
          >
            <span className="text-[10.5px] font-semibold leading-tight">{label}</span>
            {subText && (
              <span className="text-[9.5px] text-slate-300 font-medium leading-tight">
                {subText}
              </span>
            )}
          </div>,
          document.body
        )}
    </span>
  );
};

export function buildVoterTableColumns(): Column<any>[] {
  return [
    {
      key: 'epicNo',
      sortable: true,
      header: 'EPIC No.',
      render: (row: any) => <EpicCell epicNo={row.epicNo} isDead={row.isDead} />,
    },
    {
      key: 'booth',
      sortable: true,
      header: 'Booth / Serial',
      render: (row: any) => {
        const metadataItems = [
          row.serialNo ? `Serial #${row.serialNo}` : null,
          row.sectionNo ? `Sec: ${row.sectionNo}` : null,
        ].filter(Boolean);

        return (
          <div className="flex flex-col text-[10px] space-y-0.5">
            {/* Line 1: Booth Title */}
            <div className="text-slate-900 text-[10.5px] dark:text-slate-100 font-semibold truncate max-w-[200px]" title={row.boothName}>
              {row.boothName || (row.boothNumber ? `Booth #${row.boothNumber}` : 'Unassigned Booth')}
            </div>

            {/* Line 2: Serial · Sec (Clean Monospace Metadata) */}
            {metadataItems.length > 0 && (
              <div className="text-[9.5px] text-slate-600 dark:text-slate-300 font-mono font-medium">
                {metadataItems.join(' · ')}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'name',
      header: 'Voter Name',
      render: (row: any) => {
        const engName = [row.engFirstName, row.engMiddleName, row.engSurname].filter(Boolean).join(' ') || row.nameEn || '';
        const locName = [row.firstName, row.middleName, row.surname].filter(Boolean).join(' ') || row.fullName || row.name || '';
        const phone = row.mobileNo || row.mobile || row.mobileNumber;
        const familyCount = Number(row.familyInfluencedCount) || 0;
        const socialCount = Number(row.socialInfluencedCount) || 0;
        const isFamilyInf = Boolean(row.isFamilyInfluencer || familyCount > 0);
        const isSocialInf = Boolean(row.socialInfluencerScope || socialCount > 0);
        const isBothInf = isFamilyInf && isSocialInf;
        const isVol = Boolean(row.isVolunteer);
        const volMeta = isVol ? getVolunteerTypeMeta(row.volunteerRole, row.volunteerRoleName) : null;
        const isShifted = String(row.status || '').toUpperCase() === 'SHIFTED' || Boolean(row.migratedTo);

        return (
          <div className="flex items-center gap-2.5">
            <SafeImage
              src={row.avatar}
              alt={engName || locName}
              fallbackText={engName || locName}
              className="w-10 h-10 rounded-full object-cover border border-indigo-100 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/80 to-slate-100 dark:from-slate-800 dark:to-indigo-950/40 text-indigo-700 dark:text-indigo-300 shrink-0 text-[10px] font-bold shadow-2xs"
            />
            <div className="flex flex-col min-w-0 justify-center gap-0.5">
              {/* Line 1: English Voter Name + Role/Influencer Icons */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <div
                  className="font-semibold text-slate-900 dark:text-slate-100 text-[10.5px] leading-tight truncate max-w-[200px]"
                  title={engName || locName || 'Unnamed Voter'}
                >
                  {engName || locName || 'Unnamed Voter'}
                </div>
                {isBothInf ? (
                  <RoleIconWithTooltip
                    label="Family & Social Influencer"
                    subText={`Family: ${familyCount} • Social: ${socialCount}`}
                    className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-gradient-to-r from-purple-100 to-amber-100 dark:from-purple-950/70 dark:to-amber-950/70 border border-purple-200/80 dark:border-purple-800/60 shrink-0"
                  >
                    <BothInfluencerIcon size={12} />
                  </RoleIconWithTooltip>
                ) : isFamilyInf ? (
                  <RoleIconWithTooltip
                    label="Family Influencer"
                    subText={`${familyCount} ${familyCount === 1 ? 'member' : 'members'}`}
                    className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60 shrink-0"
                  >
                    <FamilyInfluencerIcon size={12} />
                  </RoleIconWithTooltip>
                ) : isSocialInf ? (
                  <RoleIconWithTooltip
                    label={
                      row.socialInfluencerScope
                        ? `Social Influencer (${String(row.socialInfluencerScope).toUpperCase()})`
                        : 'Social Influencer'
                    }
                    subText={`${socialCount} ${socialCount === 1 ? 'member' : 'members'}`}
                    className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 shrink-0"
                  >
                    <SocialInfluencerIcon size={12} />
                  </RoleIconWithTooltip>
                ) : null}
                {isVol && volMeta && (
                  <RoleIconWithTooltip
                    label="Volunteer"
                    subText={
                      volMeta.label.toLowerCase() !== 'volunteer' ? volMeta.label : undefined
                    }
                    className={`inline-flex items-center justify-center w-5 h-5 rounded-md border shrink-0 ${volMeta.badgeClass}`}
                  >
                    <VolunteerShieldIcon size={12} />
                  </RoleIconWithTooltip>
                )}
                {Array.isArray(row.tags) && row.tags.map((tagVal: string) => {
                  const label = VOTER_TAG_OPTIONS.find((o) => o.value === tagVal)?.label || tagVal;
                  const isBoothTeam = tagVal === 'booth_team';
                  return (
                    <RoleIconWithTooltip
                      key={tagVal}
                      label={label}
                      subText="Voter Tag"
                      className={`inline-flex items-center justify-center w-5 h-5 rounded-md border shrink-0 ${
                        isBoothTeam
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/60'
                          : 'bg-sky-100 text-sky-700 border-sky-200/80 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800/60'
                      }`}
                    >
                      <VoterTagIcon tag={tagVal} size={12} />
                    </RoleIconWithTooltip>
                  );
                })}
                {isShifted && (
                  <RoleIconWithTooltip
                    label="Shifted"
                    subText={row.migratedTo ? `Shifted to: ${row.migratedTo}` : undefined}
                    className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-amber-100 text-amber-700 border border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800/60 shrink-0"
                  >
                    <ArrowRightLeft size={12} />
                  </RoleIconWithTooltip>
                )}
              </div>

              {/* Line 2: Regional/Local Name below English Name */}
              {locName && locName !== engName && (
                <div
                  className="text-[10px] text-slate-600 dark:text-slate-300 font-medium leading-tight truncate max-w-[220px]"
                  title={locName}
                >
                  {locName}
                </div>
              )}

              {/* Line 3: Phone Number below Name */}
              {phone && (
                <a
                  href={`tel:${phone}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 font-mono text-[9.5px] text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors font-semibold whitespace-nowrap w-fit"
                >
                  <Phone size={9.5} className="shrink-0" />
                  <span>{formatPhoneNumber(phone)}</span>
                </a>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'relation',
      header: 'Relation',
      render: (row: any) => {
        const guardian = row.guardianName || row.relativeName;
        const relationType = row.relation || row.relationType;

        if (!guardian && !relationType) {
          return <div className="text-slate-400 dark:text-slate-600 font-mono text-[11px]">—</div>;
        }

        const primaryText = guardian || relationType;
        const subText = guardian && relationType ? relationType : null;

        return (
          <div className="flex flex-col min-w-0 justify-center gap-0.5">
            {subText && (
              <div className="text-[10.5px] text-slate-600 dark:text-slate-300 font-medium leading-tight capitalize">
                {subText.toLowerCase()}
              </div>
            )}
            <div
              className="font-medium text-slate-800 dark:text-slate-200 text-[10px] leading-tight truncate max-w-[180px]"
              title={primaryText || ''}
            >
              {primaryText}
            </div>
          </div>
        );
      },
    },
  ];
}
