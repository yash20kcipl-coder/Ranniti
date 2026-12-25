import {
  SET_INFLUENCERS_LIST,
  SET_INFLUENCERS_LOADING,
  SET_INFLUENCERS_LOADING_MORE,
  SocialInfluencer,
} from "../reducers/influencers";
import { Dispatch } from "redux";
import apiClient from "../../api/apiClient";
import toast from "../../utils/toast";

export const fetchInfluencersAction = (params?: {
  search?: string;
  boothId?: string;
  boothIds?: string[];
  type?: 'all' | 'social' | 'family';
  page?: number;
  limit?: number;
  append?: boolean;
}) => {
  return async (dispatch: Dispatch, getState: any) => {
    const isAppend = Boolean(params?.append && (params?.page || 1) > 1);
    dispatch({
      type: isAppend ? SET_INFLUENCERS_LOADING_MORE : SET_INFLUENCERS_LOADING,
      payload: true,
    });
    try {
      const state = getState();
      const userAssignedBoothIds = state?.auth?.user?.assignedBoothIds || [];
      const userRole = state?.auth?.user?.role;
      const isVolunteer = userRole === 'supporter' || userRole === 'sub_leader' || userRole === 'volunteer';

      let effectiveBoothIds = params?.boothIds;
      if (!effectiveBoothIds && params?.boothId) {
        effectiveBoothIds = [params.boothId];
      }
      if (isVolunteer && userAssignedBoothIds.length > 0 && (!effectiveBoothIds || effectiveBoothIds.length === 0)) {
        effectiveBoothIds = userAssignedBoothIds;
      }

      const limit = params?.limit || 25;
      const requestedPage = Math.max(1, params?.page || 1);

      const queryParams: any = {
        limit,
        page: requestedPage,
        isInfluencer: true,
      };

      if (params?.search?.trim()) {
        queryParams.search = params.search.trim();
      }

      if (params?.type === 'social') {
        queryParams.socialInfluencerScope = 'any';
        queryParams.influencerRole = 'social';
      } else if (params?.type === 'family') {
        queryParams.isFamilyInfluencer = true;
      }

      if (effectiveBoothIds && effectiveBoothIds.length > 0) {
        queryParams.boothIds = effectiveBoothIds.join(',');
      }

      const [response, extResponse] = await Promise.all([
        apiClient.get('/mobile/voters', { params: queryParams }),
        params?.type !== 'family'
          ? apiClient
            .get('/mobile/voters/external-influencers', {
              params: {
                search: params?.search?.trim() || undefined,
                boothIds: effectiveBoothIds && effectiveBoothIds.length > 0 ? effectiveBoothIds.join(',') : undefined,
                limit,
                page: requestedPage,
              },
            })
            .catch(() => null)
          : Promise.resolve(null),
      ]);

      const rawVoters = response.data?.data?.voters || (Array.isArray(response.data?.data) ? response.data.data : []);
      const rawExternal = extResponse?.data?.data?.externalInfluencers || [];
      const voterPagination = response.data?.data?.pagination;
      const extPagination = extResponse?.data?.data?.pagination;
      const voterTotal = Number(voterPagination?.total ?? response.data?.data?.total ?? rawVoters.length);
      const extTotal = Number(extPagination?.total ?? rawExternal.length);
      const totalCount = voterTotal + extTotal;
      const voterTotalPages = Number(voterPagination?.totalPages ?? (Math.ceil(voterTotal / limit) || 1));
      const extTotalPages = Number(extPagination?.totalPages ?? (Math.ceil(extTotal / limit) || 1));
      const totalPages = Math.max(voterTotalPages, extTotalPages, 1);

      const externalInfluencers: SocialInfluencer[] = (Array.isArray(rawExternal) ? rawExternal : []).map((ext: any) => ({
        id: String(ext.id),
        name: ext.name || 'External Influencer',
        englishName: ext.name || undefined,
        profession: ext.profession || '',
        mobile: ext.mobileNo || '',
        influenceArea: ext.boothName || (ext.boothNumber ? `Booth #${ext.boothNumber}` : ''),
        socialInfluencerScope: ext.socialInfluencerScope || 'booth',
        isFamilyInfluencer: false,
        isExternal: true,
        influencedVotersCount: Number(ext.influencedVotersCount || 0),
        influencedVoters: [],
      }));

      const influencers: SocialInfluencer[] = (Array.isArray(rawVoters) ? rawVoters : []).map((v: any) => {
        const englishName = [v.engFirstName, v.engMiddleName, v.engSurname].filter(Boolean).join(' ') || v.englishName || v.engName || '';
        const hindiName = [v.firstName, v.middleName, v.surname].filter(Boolean).join(' ') || v.hindiName || v.name || '';
        return {
          id: String(v.id),
          name: englishName || hindiName || v.fullName || 'Unknown Influencer',
          englishName: englishName || undefined,
          hindiName: hindiName || undefined,
          profession: v.profession || v.professionType || 'Community Leader',
          mobile: v.mobileNumber || v.mobileNo || v.mobile || '',
          photo: v.photo || v.avatar || undefined,
          avatar: v.avatar || v.photo || undefined,
          partyId: v.partyId || undefined,
          supportingParty: v.partyName || undefined,
          partyAbbreviation: v.partyAbbreviation || undefined,
          partySymbol: v.partySymbol || undefined,
          influenceArea: v.socialInfluenceArea || v.address || v.boothName || `Booth #${v.boothNumber || '—'}`,
          socialInfluencerScope: v.socialInfluencerScope || null,
          isFamilyInfluencer: Boolean(v.isFamilyInfluencer),
          influencedVotersCount: Number(v.socialInfluencedCount ?? v.influencedVoterCount ?? v.influencedVotersCount ?? (v.familyMembers ? v.familyMembers.length : 0)),
          influencedVoters: (v.familyMembers || v.influencedVoters || []).map((mem: any) => {
            const mEng = [mem.engFirstName, mem.engMiddleName, mem.engSurname].filter(Boolean).join(' ') || mem.englishName || mem.engName || '';
            const mHindi = [mem.firstName, mem.middleName, mem.surname].filter(Boolean).join(' ') || mem.hindiName || mem.name || '';
            return {
              id: String(mem.id),
              name: mEng || mHindi || mem.fullName || 'Voter',
              englishName: mEng || undefined,
              hindiName: mHindi || undefined,
              epicNo: mem.epicNo || mem.epic_no || '—',
              mobile: mem.mobileNumber || mem.mobileNo || mem.mobile || '',
              avatar: mem.avatar || mem.photo || undefined,
              boothNo: mem.boothNumber ? `Booth #${mem.boothNumber}` : (mem.boothNo || '—'),
            };
          }),
        };
      });

      const mergedInfluencers = [...externalInfluencers, ...influencers];
      const hasMore = requestedPage < totalPages && mergedInfluencers.length > 0;

      dispatch({
        type: SET_INFLUENCERS_LIST,
        payload: {
          influencers: mergedInfluencers,
          totalCount,
          page: requestedPage,
          totalPages,
          hasMore,
          append: isAppend,
        },
      });
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to fetch influencers';
      toast.error(msg);
      if (!isAppend) {
        dispatch({
          type: SET_INFLUENCERS_LIST,
          payload: {
            influencers: [],
            totalCount: 0,
            page: 1,
            totalPages: 1,
            hasMore: false,
            append: false,
          },
        });
      }
    } finally {
      dispatch({
        type: isAppend ? SET_INFLUENCERS_LOADING_MORE : SET_INFLUENCERS_LOADING,
        payload: false,
      });
    }
  };
};

export const createExternalInfluencerAction = (payload: {
  name: string;
  mobileNo: string;
  boothId?: string | null;
  socialInfluencerScope?: 'booth' | 'ac';
  profession?: string | null;
}) => {
  return async () => {
    const response = await apiClient.post('/mobile/voters/external-influencers', payload);
    return response.data?.data || response.data;
  };
};

export const deleteExternalInfluencerAction = (id: string) => {
  return async () => {
    const response = await apiClient.delete(`/mobile/voters/external-influencers/${id}`);
    return response.data?.data || response.data;
  };
};

export const fetchInfluencedVotersAction = (influencerId: string) => {
  return async () => {
    const response = await apiClient.get('/mobile/voters', {
      params: { socialInfluencerId: influencerId, limit: 50, page: 1 },
    });
    const rawVoters = response.data?.data?.voters || (Array.isArray(response.data?.data) ? response.data.data : []);
    return (Array.isArray(rawVoters) ? rawVoters : []).map((mem: any) => {
      const mEng = [mem.engFirstName, mem.engMiddleName, mem.engSurname].filter(Boolean).join(' ') || mem.englishName || mem.engName || '';
      const mHindi = [mem.firstName, mem.middleName, mem.surname].filter(Boolean).join(' ') || mem.hindiName || mem.name || '';
      return {
        id: String(mem.id),
        name: mEng || mHindi || mem.fullName || 'Voter',
        englishName: mEng || undefined,
        hindiName: mHindi || undefined,
        epicNo: mem.epicNo || mem.epic_no || '—',
        mobile: mem.mobileNumber || mem.mobileNo || mem.mobile || '',
        avatar: mem.avatar || mem.photo || undefined,
        boothNo: mem.boothNumber ? `Booth #${mem.boothNumber}` : (mem.boothNo || '—'),
      };
    });
  };
};
