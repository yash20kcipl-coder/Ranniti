import {
  Voter,
  ADD_NEW_VOTER,
  SET_VOTERS_LIST,
  APPEND_VOTERS_LIST,
  SET_VOTER_FILTERS,
  UPDATE_VOTER_PARTY,
  SET_VOTERS_LOADING,
  SET_VOTERS_LOADING_MORE,
  SET_VOTERS_PAGINATION,
  TOGGLE_VOTED_STATUS,
  UPDATE_VOTER_DETAILS,
  VoterState,
  SET_VOTER_VIEW_MODE,
  SET_SOCIETIES_LIST,
  APPEND_SOCIETIES_LIST,
  SET_SOCIETIES_LOADING,
  SET_SOCIETIES_LOADING_MORE,
  SET_SOCIETIES_PAGINATION,
  SocietyGroupItem,
} from "../reducers/voters";
import { INCREMENT_DASHBOARD_VOTE, DECREMENT_DASHBOARD_VOTE } from "../reducers/dashboard";
import { Dispatch } from "redux";
import { RootState } from "../store";
import { TranslationKeys } from "../../languages/en";
import toast from "../../utils/toast";
import apiClient from "../../api/apiClient";
import { prepareFileForUpload } from "../../utils/fileUtils";

/** A photo picked on the phone is uploaded first; the voter record stores the server's path. */
const uploadVoterPhoto = async (photo?: string | null): Promise<string | null> => {
  if (!photo) return null;
  if (!/^(file|content):/.test(photo)) return photo;
  const form = new FormData();
  form.append('file', prepareFileForUpload(photo, 'voter.jpg'));
  const response = await apiClient.post('/uploads', form, {
    params: { category: 'voters' },
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data.filePath;
};

export interface FetchVotersOptions {
  page?: number;
  limit?: number;
  isLoadMore?: boolean;
}

export const mapApiVoterToVoter = (item: any): Voter => {
  const hindiName = [item.firstName, item.middleName, item.surname].filter(Boolean).join(' ') || item.name || '';
  const englishName = [item.engFirstName, item.engMiddleName, item.engSurname].filter(Boolean).join(' ') || item.englishName || '';
  const fullName = englishName || hindiName || item.name || 'Voter';

  return {
    id: item.id,
    name: fullName,
    hindiName: hindiName || fullName,
    englishName: englishName || fullName,
    firstName: item.firstName,
    middleName: item.middleName,
    surname: item.surname,
    engFirstName: item.engFirstName,
    engMiddleName: item.engMiddleName,
    engSurname: item.engSurname,
    relativeName: item.guardianName || item.relativeName || item.fatherName || item.husbandName || '',
    relation: item.relation || '',
    guardianName: item.guardianName || item.relativeName || '',
    age: Number(item.age) || 0,
    dob: item.dob || '',
    gender: item.gender || 'Male',
    epicNo: item.epicNo || '',
    mobile: item.mobileNo || item.mobile || '',
    mobileNo: item.mobileNo || item.mobile || '',
    email: item.email || '',
    image: item.avatar || item.image || '',
    avatar: item.avatar || item.image || '',
    aadhaarNo: item.aadhaarNo || '',
    panNo: item.panNo || '',

    // Electoral Details
    pcName: item.pcName || '',
    acName: item.acName || '',
    wardNo: item.wardNo || (item.sectionNo ? `Ward ${item.sectionNo}` : ''),
    boothNo: item.boothName || (item.boothNumber ? `Booth #${item.boothNumber}` : (item.boothNo || '')),
    boothName: item.boothName || '',
    boothNumber: item.boothNumber,
    boothId: item.boothId ? String(item.boothId) : (item.booth_id ? String(item.booth_id) : ''),
    acId: item.acId ? String(item.acId) : (item.ac_id ? String(item.ac_id) : ''),
    pcId: item.pcId ? String(item.pcId) : (item.pc_id ? String(item.pc_id) : ''),
    stateId: item.stateId ? String(item.stateId) : (item.state_id ? String(item.state_id) : ''),
    districtId: item.districtId ? String(item.districtId) : (item.district_id ? String(item.district_id) : ''),
    serialNo: Number(item.serialNo) || 0,
    sectionNo: item.sectionNo || '',
    houseNo: item.houseNo || '',

    // Location
    address: item.fullAddress || item.voterAddress || item.address || item.houseNo || '',
    fullAddress: item.fullAddress || item.voterAddress || item.address || '',
    voterAddress: item.voterAddress || '',
    taluka: item.taluka || '',
    village: item.village || '',
    districtName: item.districtName || '',
    stateName: item.stateName || '',

    // Socio-demographics
    religionId: item.religionId ? String(item.religionId) : (item.religion_id ? String(item.religion_id) : ''),
    casteId: item.casteId ? String(item.casteId) : (item.caste_id ? String(item.caste_id) : ''),
    casteName: item.casteName || '',
    subcasteName: item.subcasteName || '',
    religionName: item.religionName || '',
    bloodGroup: item.bloodGroup || '',
    professionType: item.professionType || '',
    profession: item.profession || '',

    // Political & Status
    voterType: item.voterType || '',
    partyId: item.partyId ? String(item.partyId) : (item.party_id ? String(item.party_id) : ''),
    supportingParty: item.partyName || item.partyAbbreviation || item.supportingParty || item.voterType || 'Undecided',
    partyName: item.partyName || '',
    partyAbbreviation: item.partyAbbreviation || '',
    partySymbol: item.partySymbol || '',
    partyColor: item.partyColor || '',
    politicalView: (item.politicalView || item.voterType || 'Pending') as any,
    status: item.status || 'Active',
    isDead: Boolean(item.isDead),
    isShifted: Boolean(item.isShifted),

    // Influencers & Family
    familyId: item.familyId || undefined,
    isFamilyHead: Boolean(item.isFamilyInfluencer) || Boolean(item.isFamilyHead),
    isFamilyInfluencer: Boolean(item.isFamilyInfluencer),
    familyInfluencerId: item.familyInfluencerId || undefined,
    familyInfluencerName: item.familyInfluencerName || '',
    familyInfluencedCount: Number(item.familyInfluencedCount) || 0,
    socialInfluencerScope: item.socialInfluencerScope || null,
    socialInfluencerId: item.socialInfluencerId || undefined,
    socialInfluencerName: item.socialInfluencerName || '',
    socialInfluencerEpic: item.socialInfluencerEpic || '',
    socialInfluencedCount: Number(item.socialInfluencedCount) || 0,
    tags: Array.isArray(item.tags) ? item.tags : [],
    migratedTo: item.migratedTo || undefined,
  };
};

const getVotersQueryKey = (filters: VoterState['filters']) => JSON.stringify(filters);

// Societies are only narrowed by these filters
const getSocietiesQueryKey = ({ search, boothNo, acId }: VoterState['filters']) =>
  JSON.stringify([search, boothNo, acId]);

/** True when the loaded voters were fetched with different filters than the current ones */
export const isVoterListStale = (state: VoterState) =>
  state.pagination.queryKey !== getVotersQueryKey(state.filters);

/** True when the loaded societies were fetched with different filters than the current ones */
export const isSocietyListStale = (state: VoterState) =>
  state.societiesPagination.queryKey !== getSocietiesQueryKey(state.filters);

export const fetchVotersAction = (
  pageOrOptions: number | FetchVotersOptions = 1,
  isLoadMore: boolean = false,
  customLimit?: number
) => {
  return async (dispatch: Dispatch, getState: () => RootState) => {
    const options: FetchVotersOptions =
      typeof pageOrOptions === 'object' && pageOrOptions !== null
        ? pageOrOptions
        : { page: pageOrOptions, isLoadMore, limit: customLimit };

    const targetPage = Math.max(1, options.page ?? 1);
    const loadMore = Boolean(options.isLoadMore);
    const queryKey = getVotersQueryKey(getState().voters.filters);
    // A slow response must not overwrite the results of a newer search
    const isSuperseded = () => queryKey !== getVotersQueryKey(getState().voters.filters);

    if (loadMore) {
      dispatch({ type: SET_VOTERS_LOADING_MORE, payload: true });
    } else {
      dispatch({ type: SET_VOTERS_LOADING, payload: true });
    }

    try {
      const { filters, pagination } = getState().voters;
      const targetLimit = options.limit || pagination?.limit || 25;

      const params: any = {
        page: targetPage,
        limit: targetLimit,
      };

      if (filters.search) params.search = filters.search;
      if (filters.boothNo && filters.boothNo !== 'All') params.boothId = filters.boothNo;
      if (filters.acId && filters.acId !== 'All') params.acId = filters.acId;
      if (filters.supportingParty && filters.supportingParty !== 'All') params.partyId = filters.supportingParty;
      if (filters.voterType && filters.voterType !== 'All') params.voterType = filters.voterType;
      if (filters.gender && filters.gender !== 'all') params.gender = filters.gender;
      if (filters.ageGroup) params.ageGroup = filters.ageGroup;
      if (filters.isDead !== undefined && filters.isDead !== '' && filters.isDead !== 'all') params.isDead = filters.isDead;
      if (filters.influencerRole && filters.influencerRole !== 'all') {
        params.influencerRole = filters.influencerRole;
        if (filters.influencerRole === 'family') params.isFamilyInfluencer = true;
        if (filters.influencerRole === 'social') params.socialInfluencerScope = 'any';
      }
      if (filters.tags && filters.tags !== 'all') params.tags = filters.tags;
      if (filters.society) params.society = filters.society;

      const response = await apiClient.get('/mobile/voters', { params });
      if (isSuperseded()) return;
      const apiData = response?.data?.data?.voters || response?.data?.voters || [];
      const apiPagination = response?.data?.data?.pagination || response?.data?.pagination;

      const mappedVoters: Voter[] = apiData.map(mapApiVoterToVoter);

      const total = apiPagination?.total ?? (loadMore ? (pagination?.total || 0) : mappedVoters.length);
      const totalPages = apiPagination?.totalPages !== undefined
        ? apiPagination.totalPages
        : (total === 0 ? 0 : Math.ceil(total / targetLimit));
      const currentPage = apiPagination?.page ?? targetPage;
      const hasMore = total > 0 && currentPage < totalPages;

      dispatch({
        type: SET_VOTERS_PAGINATION,
        payload: {
          page: currentPage,
          limit: targetLimit,
          total,
          totalPages,
          hasMore,
          queryKey,
        },
      });

      if (loadMore) {
        dispatch({ type: APPEND_VOTERS_LIST, payload: mappedVoters });
      } else {
        dispatch({ type: SET_VOTERS_LIST, payload: mappedVoters });
      }
    } catch (e: any) {
      if (isSuperseded()) return;
      console.error('Fetch voters failed:', e);
      toast.error(e?.response?.data?.message || "Failed to load voters directory.");
      if (!loadMore) {
        dispatch({ type: SET_VOTERS_LIST, payload: [] });
      }
    } finally {
      if (loadMore) {
        dispatch({ type: SET_VOTERS_LOADING_MORE, payload: false });
      } else if (!isSuperseded()) {
        dispatch({ type: SET_VOTERS_LOADING, payload: false });
      }
    }
  };
};

export const loadMoreVotersAction = () => {
  return async (dispatch: Dispatch, getState: () => RootState) => {
    const { pagination, loading, loadingMore, voters } = getState().voters;
    if (
      loading ||
      loadingMore ||
      !pagination?.hasMore ||
      !voters ||
      voters.length === 0 ||
      pagination.total === 0 ||
      pagination.page >= pagination.totalPages
    ) {
      return;
    }
    (fetchVotersAction(pagination.page + 1, true) as any)(dispatch, getState);
  };
};

export const setVoterFiltersAction = (filters: any) => {
  return (dispatch: Dispatch, getState: () => RootState) => {
    dispatch({
      type: SET_VOTER_FILTERS,
      payload: filters,
    });
    const affectsSocieties =
      'search' in filters ||
      'boothNo' in filters ||
      'acId' in filters;

    // Only the visible list is fetched; the other one refreshes when the user switches to it
    if (getState().voters.viewMode !== 'societies') {
      (fetchVotersAction(1, false) as any)(dispatch, getState);
    } else if (affectsSocieties) {
      (fetchSocietiesAction(1, false) as any)(dispatch, getState);
    }
  };
};

export const setVoterViewModeAction = (viewMode: 'voters' | 'societies') => {
  return (dispatch: Dispatch, getState: () => RootState) => {
    dispatch({ type: SET_VOTER_VIEW_MODE, payload: viewMode });
    const state = getState().voters;
    if (viewMode === 'societies') {
      if (isSocietyListStale(state)) {
        (fetchSocietiesAction(1, false) as any)(dispatch, getState);
      }
    } else if (isVoterListStale(state)) {
      (fetchVotersAction(1, false) as any)(dispatch, getState);
    }
  };
};

export const fetchSocietiesAction = (
  page: number = 1,
  isLoadMore: boolean = false,
  customLimit?: number
) => {
  return async (dispatch: Dispatch, getState: () => RootState) => {
    const targetPage = Math.max(1, page);
    const queryKey = getSocietiesQueryKey(getState().voters.filters);
    const isSuperseded = () => queryKey !== getSocietiesQueryKey(getState().voters.filters);
    if (isLoadMore) {
      dispatch({ type: SET_SOCIETIES_LOADING_MORE, payload: true });
    } else {
      dispatch({ type: SET_SOCIETIES_LOADING, payload: true });
    }

    try {
      const { filters, societiesPagination } = getState().voters;
      const targetLimit = customLimit || societiesPagination?.limit || 20;

      const params: any = {
        page: targetPage,
        limit: targetLimit,
      };

      if (filters.search) params.search = filters.search;
      if (filters.boothNo && filters.boothNo !== 'All') params.boothId = filters.boothNo;
      if (filters.acId && filters.acId !== 'All') params.acId = filters.acId;

      const response = await apiClient.get('/mobile/voters/societies', { params });
      if (isSuperseded()) return;
      const societies: SocietyGroupItem[] = response?.data?.data?.societies || [];
      const apiPagination = response?.data?.data?.pagination;

      const total = apiPagination?.total ?? (isLoadMore ? (societiesPagination?.total || 0) : societies.length);
      const totalPages = apiPagination?.totalPages ?? (total === 0 ? 0 : Math.ceil(total / targetLimit));
      const hasMore = total > 0 && targetPage < totalPages;

      dispatch({
        type: SET_SOCIETIES_PAGINATION,
        payload: {
          page: targetPage,
          limit: targetLimit,
          total,
          totalPages,
          hasMore,
          queryKey,
        },
      });

      if (isLoadMore) {
        dispatch({ type: APPEND_SOCIETIES_LIST, payload: societies });
      } else {
        dispatch({ type: SET_SOCIETIES_LIST, payload: societies });
      }
    } catch (e: any) {
      if (isSuperseded()) return;
      console.error('Fetch societies error:', e);
      toast.error(e?.response?.data?.message || 'Failed to load societies');
    } finally {
      if (isLoadMore) {
        dispatch({ type: SET_SOCIETIES_LOADING_MORE, payload: false });
      } else if (!isSuperseded()) {
        dispatch({ type: SET_SOCIETIES_LOADING, payload: false });
      }
    }
  };
};

export const loadMoreSocietiesAction = () => {
  return (dispatch: Dispatch, getState: () => RootState) => {
    const { societies, societiesPagination, societiesLoading, societiesLoadingMore } = getState().voters;
    if (
      societiesLoading ||
      societiesLoadingMore ||
      !societiesPagination ||
      !societiesPagination.hasMore ||
      societies.length === 0 ||
      societiesPagination.total === 0 ||
      societiesPagination.page >= societiesPagination.totalPages
    ) {
      return;
    }
    (fetchSocietiesAction(societiesPagination.page + 1, true) as any)(dispatch, getState);
  };
};

export const toggleVotedStatusAction = (voterId: string, currentIsVoted?: boolean, electionId?: string, boothId?: string) => {
  return async (dispatch: Dispatch) => {
    try {
      const newStatus = currentIsVoted !== undefined ? !currentIsVoted : true;
      await apiClient.post('/mobile/election/mark-voted', {
        voterId,
        hasVoted: newStatus,
        electionId,
        boothId,
      });
      dispatch({ type: TOGGLE_VOTED_STATUS, payload: voterId });
      dispatch({ type: newStatus ? INCREMENT_DASHBOARD_VOTE : DECREMENT_DASHBOARD_VOTE });
      toast.success(newStatus ? "Voter marked as voted" : "Voter marked as unvoted");
    } catch (e: any) {
      console.error('Toggle voted status error:', e);
      toast.error(e?.response?.data?.message || "Failed to update voted status.");
    }
  };
};

export const updateVoterPartyAction = (
  voterId: string,
  partyId: string | null,
  partyName: string
) => {
  return async (dispatch: Dispatch) => {
    try {
      const isDeselected = !partyId || partyId === 'null' || partyId === 'undefined';
      const cleanPartyId = isDeselected ? null : partyId;
      const response = await apiClient.put(`/mobile/voters/${voterId}`, {
        partyId: cleanPartyId,
      });
      const updatedVoter = response?.data?.data || response?.data;
      const mapped = updatedVoter ? mapApiVoterToVoter(updatedVoter) : null;

      dispatch({
        type: UPDATE_VOTER_PARTY,
        payload: {
          voterId,
          party: isDeselected ? 'Undecided' : partyName,
          partyId: cleanPartyId,
          partyName: isDeselected ? '' : (mapped?.partyName || updatedVoter?.partyName || partyName),
          partyAbbreviation: isDeselected ? '' : (mapped?.partyAbbreviation || updatedVoter?.partyAbbreviation || ''),
          partySymbol: isDeselected ? '' : (mapped?.partySymbol || updatedVoter?.partySymbol || ''),
          partyColor: isDeselected ? '' : (mapped?.partyColor || updatedVoter?.partyColor || ''),
          supportingParty: isDeselected ? 'Undecided' : (mapped?.supportingParty || updatedVoter?.supportingParty || partyName),
        },
      });
      toast.success(
        isDeselected
          ? 'Party selection cleared'
          : `Supporting party updated to ${partyName}`
      );
    } catch (e: any) {
      console.error('Update voter party error:', e);
      toast.error(e?.response?.data?.message || "Failed to update supporting party.");
    }
  };
};

type Translate = (key: TranslationKeys) => string;

const toTrimmedOrNull = (val: any): string | null => {
  if (val === null || val === undefined) return null;
  const trimmed = String(val).trim();
  return trimmed || null;
};

export const addVoterAction = (newVoter: Record<string, any>, t: Translate) => {
  return async (dispatch: Dispatch) => {
    try {
      const v = newVoter as any;
      const payload: Record<string, any> = {
        epicNo: String(v.epicNo ?? '').toUpperCase().trim(),
        engFirstName: String(v.engFirstName ?? v.name ?? '').trim(),
        engMiddleName: toTrimmedOrNull(v.engMiddleName),
        engSurname: toTrimmedOrNull(v.engSurname),
        firstName: toTrimmedOrNull(v.firstName ?? v.hindiName),
        middleName: toTrimmedOrNull(v.middleName),
        surname: toTrimmedOrNull(v.surname),
        guardianName: toTrimmedOrNull(v.guardianName ?? v.relativeName),
        relativeName: toTrimmedOrNull(v.relativeName ?? v.guardianName),
        relation: v.relation || null,
        gender: v.gender || 'Male',
        dob: v.dob || null,
        age: v.age ? Number(v.age) : null,
        bloodGroup: toTrimmedOrNull(v.bloodGroup),
        status: v.status || 'ACTIVE',
        isDead: Boolean(v.isDead),
        voterType: v.voterType || v.supportingParty || 'Voter',
        avatar: await uploadVoterPhoto(v.avatar || v.image),

        // Electoral Geography
        stateId: v.stateId || null,
        districtId: v.districtId || null,
        pcId: v.pcId || null,
        acId: v.acId || null,
        boothId: v.boothId || v.boothNo || null,
        serialNo: v.serialNo ? Number(v.serialNo) : null,
        sectionNo: v.sectionNo ? Number(v.sectionNo) : null,
        houseNo: toTrimmedOrNull(v.houseNo),
        village: toTrimmedOrNull(v.village),
        taluka: toTrimmedOrNull(v.taluka),
        fullAddress: toTrimmedOrNull(v.fullAddress ?? v.address),
        voterAddress: toTrimmedOrNull(v.voterAddress),

        // Party & Influencers
        partyId: v.partyId || null,
        isFamilyInfluencer: Boolean(v.isFamilyInfluencer),
        socialInfluencerScope: v.socialInfluencerScope || null,
        familyInfluencerId: v.isFamilyInfluencer ? null : (v.familyInfluencerId || null),
        socialInfluencerId: v.socialInfluencerId || null,
        tags: Array.isArray(v.tags) ? v.tags : [],
        migratedTo: toTrimmedOrNull(v.migratedTo),

        // Demographics & Contact
        mobileNo: toTrimmedOrNull(v.mobileNo ?? v.mobile),
        email: toTrimmedOrNull(v.email),
        aadhaarNo: toTrimmedOrNull(v.aadhaarNo),
        panNo: toTrimmedOrNull(v.panNo),
        religionId: v.religionId || null,
        religionName: toTrimmedOrNull(v.religionName),
        casteId: v.casteId || null,
        casteName: toTrimmedOrNull(v.casteName),
        subcasteName: toTrimmedOrNull(v.subcasteName),
        professionType: toTrimmedOrNull(v.professionType),
        profession: toTrimmedOrNull(v.profession),
      };

      const response = await apiClient.post('/mobile/voters', payload);
      const rawVoter = response?.data?.data || response?.data || payload;
      const mapped = mapApiVoterToVoter(rawVoter);
      dispatch({ type: ADD_NEW_VOTER, payload: mapped });
      toast.success(t('voterAdded'));
      return mapped;
    } catch (e: any) {
      console.error('Add voter error:', e);
      toast.error(e?.response?.data?.message || t('voterSaveFailed'));
      throw e;
    }
  };
};

export const updateVoterAction = (voterData: Record<string, any>, t: Translate) => {
  return async (dispatch: Dispatch) => {
    try {
      if (!voterData.id) return;
      const v = voterData as any;
      const payload: Record<string, any> = {
        ...(v.epicNo !== undefined && { epicNo: String(v.epicNo ?? '').toUpperCase().trim() }),
        ...(v.engFirstName !== undefined && { engFirstName: String(v.engFirstName ?? '').trim() }),
        ...(v.engMiddleName !== undefined && { engMiddleName: toTrimmedOrNull(v.engMiddleName) }),
        ...(v.engSurname !== undefined && { engSurname: toTrimmedOrNull(v.engSurname) }),
        ...(v.firstName !== undefined && { firstName: toTrimmedOrNull(v.firstName) }),
        ...(v.middleName !== undefined && { middleName: toTrimmedOrNull(v.middleName) }),
        ...(v.surname !== undefined && { surname: toTrimmedOrNull(v.surname) }),
        ...(v.guardianName !== undefined && { guardianName: toTrimmedOrNull(v.guardianName) }),
        ...(v.relativeName !== undefined && { relativeName: toTrimmedOrNull(v.relativeName) }),
        ...(v.relation !== undefined && { relation: v.relation || null }),
        ...(v.gender !== undefined && { gender: v.gender }),
        ...(v.dob !== undefined && { dob: v.dob || null }),
        ...(v.age !== undefined && { age: v.age ? Number(v.age) : null }),
        ...(v.bloodGroup !== undefined && { bloodGroup: toTrimmedOrNull(v.bloodGroup) }),
        ...(v.status !== undefined && { status: v.status }),
        ...(v.isDead !== undefined && { isDead: Boolean(v.isDead) }),
        ...(v.voterType !== undefined && { voterType: v.voterType }),
        ...(v.avatar !== undefined && { avatar: await uploadVoterPhoto(v.avatar) }),

        // Electoral Geography
        ...(v.stateId !== undefined && { stateId: v.stateId || null }),
        ...(v.districtId !== undefined && { districtId: v.districtId || null }),
        ...(v.pcId !== undefined && { pcId: v.pcId || null }),
        ...(v.acId !== undefined && { acId: v.acId || null }),
        ...(v.boothId !== undefined && { boothId: v.boothId || null }),
        ...(v.serialNo !== undefined && { serialNo: v.serialNo ? Number(v.serialNo) : null }),
        ...(v.sectionNo !== undefined && { sectionNo: v.sectionNo ? Number(v.sectionNo) : null }),
        ...(v.houseNo !== undefined && { houseNo: toTrimmedOrNull(v.houseNo) }),
        ...(v.village !== undefined && { village: toTrimmedOrNull(v.village) }),
        ...(v.taluka !== undefined && { taluka: toTrimmedOrNull(v.taluka) }),
        ...(v.fullAddress !== undefined && { fullAddress: toTrimmedOrNull(v.fullAddress) }),
        ...(v.voterAddress !== undefined && { voterAddress: toTrimmedOrNull(v.voterAddress) }),

        // Party & Influencers
        ...(v.partyId !== undefined && { partyId: v.partyId || null }),
        ...(v.isFamilyInfluencer !== undefined && { isFamilyInfluencer: Boolean(v.isFamilyInfluencer) }),
        ...(v.socialInfluencerScope !== undefined && { socialInfluencerScope: v.socialInfluencerScope || null }),
        ...(v.familyInfluencerId !== undefined && {
          familyInfluencerId: v.isFamilyInfluencer ? null : (v.familyInfluencerId || null),
        }),
        ...(v.socialInfluencerId !== undefined && { socialInfluencerId: v.socialInfluencerId || null }),
        ...(v.tags !== undefined && { tags: Array.isArray(v.tags) ? v.tags : [] }),
        ...(v.migratedTo !== undefined && { migratedTo: toTrimmedOrNull(v.migratedTo) }),

        // Demographics & Contact
        ...((v.mobileNo !== undefined || v.mobile !== undefined) && {
          mobileNo: toTrimmedOrNull(v.mobileNo ?? v.mobile),
        }),
        ...(v.email !== undefined && { email: toTrimmedOrNull(v.email) }),
        ...(v.aadhaarNo !== undefined && { aadhaarNo: toTrimmedOrNull(v.aadhaarNo) }),
        ...(v.panNo !== undefined && { panNo: toTrimmedOrNull(v.panNo) }),
        ...(v.religionId !== undefined && { religionId: v.religionId || null }),
        ...(v.religionName !== undefined && { religionName: toTrimmedOrNull(v.religionName) }),
        ...(v.casteId !== undefined && { casteId: v.casteId || null }),
        ...(v.casteName !== undefined && { casteName: toTrimmedOrNull(v.casteName) }),
        ...(v.subcasteName !== undefined && { subcasteName: toTrimmedOrNull(v.subcasteName) }),
        ...(v.professionType !== undefined && { professionType: toTrimmedOrNull(v.professionType) }),
        ...(v.profession !== undefined && { profession: toTrimmedOrNull(v.profession) }),
      };

      const response = await apiClient.put(`/mobile/voters/${v.id}`, payload);
      const rawVoter = response?.data?.data || response?.data || { ...v, ...payload };
      const mapped = mapApiVoterToVoter(rawVoter);
      dispatch({ type: UPDATE_VOTER_DETAILS, payload: mapped });
      const pointsEarned = Number(rawVoter?.pointsEarned || 0);
      if (pointsEarned > 0) {
        toast.success(`${t('voterSaved')} (+${pointsEarned} ${t('ptsSuffix')})`);
        import("./dashboard").then(({ fetchMySurveyScoreAction }) => {
          (dispatch as any)(fetchMySurveyScoreAction());
        }).catch(() => {});
      } else {
        toast.success(t('voterSaved'));
      }
      return mapped;
    } catch (e: any) {
      console.error('Update voter error:', e);
      toast.error(e?.response?.data?.message || t('voterSaveFailed'));
      throw e;
    }
  };
};

export const fetchVoterByIdAction = (voterId: string) => {
  return async (dispatch: Dispatch) => {
    try {
      const response = await apiClient.get(`/mobile/voters/${voterId}`);
      const rawVoter = response?.data?.data || response?.data;
      if (rawVoter) {
        const mapped = mapApiVoterToVoter(rawVoter);
        dispatch({ type: UPDATE_VOTER_DETAILS, payload: mapped });
        return {
          ...rawVoter,
          ...mapped,
          // fullAddress falls back to the voter roll address for display, a form needs the saved one
          currentAddress: rawVoter.fullAddress || '',
          boothId: rawVoter.boothId || mapped.boothId || '',
          acId: rawVoter.acId || mapped.acId || '',
          pcId: rawVoter.pcId || mapped.pcId || '',
          stateId: rawVoter.stateId || mapped.stateId || '',
          districtId: rawVoter.districtId || mapped.districtId || '',
          partyId: rawVoter.partyId || mapped.partyId || '',
          religionId: rawVoter.religionId || mapped.religionId || '',
          casteId: rawVoter.casteId || mapped.casteId || '',
        };
      }
    } catch (e: any) {
      console.error('Fetch voter by id error:', e);
    }
    return null;
  };
};

export const fetchFamilyCandidatesAction = (params: Record<string, any>) => {
  return async () => {
    try {
      const res = await apiClient.get('/mobile/voters/family-candidates', { params });
      return res?.data?.data || res?.data;
    } catch (err: any) {
      console.error('Fetch family candidates error:', err);
      throw err;
    }
  };
};

export const fetchSocialCandidatesAction = (params: Record<string, any>) => {
  return async () => {
    try {
      const res = await apiClient.get('/mobile/voters/social-candidates', { params });
      return res?.data?.data || res?.data;
    } catch (err: any) {
      console.error('Fetch social candidates error:', err);
      throw err;
    }
  };
};

export const bulkAssignInfluencerAction = (payload: {
  influencerId: string | null;
  influencerType: 'family' | 'social';
  voterIds: string[];
}) => {
  return async () => {
    try {
      const res = await apiClient.post('/mobile/voters/bulk-assign-influencer', payload);
      return res?.data?.data || res?.data;
    } catch (err: any) {
      console.error('Bulk assign influencer error:', err);
      throw err;
    }
  };
};

export const bulkAssignVoterTagsAction = (payload: {
  voterIds: string[];
  tags: string[];
  mode?: 'add' | 'remove' | 'replace';
}) => {
  return async (dispatch: Dispatch) => {
    try {
      const res = await apiClient.post('/mobile/voters/bulk-assign-tags', payload);
      await dispatch(fetchVotersAction(1, false) as any);
      return res?.data?.data || res?.data;
    } catch (err: any) {
      console.error('Bulk assign voter tags error:', err);
      toast.error(err?.response?.data?.message || 'Failed to update voter tags');
      throw err;
    }
  };
};

export interface LogInteractionPayload {
  voterId?: string;
  boothId?: string;
  activityType: 'call' | 'whatsapp' | 'sms';
  metadata?: Record<string, any>;
}

export const logVolunteerInteractionAction = (payload: LogInteractionPayload) => {
  return async () => {
    try {
      const res = await apiClient.post('/mobile/voters/interactions/log', payload);
      return res?.data?.data || res?.data;
    } catch (err: any) {
      console.warn('Volunteer interaction log telemetry error:', err?.message || err);
      return null;
    }
  };
};

export const fetchVoterFamilyAction = (voterId: string) => {
  return async () => {
    try {
      const res = await apiClient.get(`/mobile/voters/${voterId}/family`);
      return res?.data?.data || null;
    } catch (err: any) {
      console.error('Fetch voter family error:', err);
      const msg = err?.response?.data?.message || 'Failed to load family members';
      toast.error(msg);
      return null;
    }
  };
};


