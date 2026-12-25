export const SET_INFLUENCERS_LIST = "SET_INFLUENCERS_LIST";
export const SET_INFLUENCERS_LOADING = "SET_INFLUENCERS_LOADING";
export const SET_INFLUENCERS_LOADING_MORE = "SET_INFLUENCERS_LOADING_MORE";

export interface SocialInfluencer {
  id: string;
  name: string;
  englishName?: string;
  hindiName?: string;
  profession: string;
  mobile: string;
  photo?: string;
  avatar?: string;
  partyId?: string;
  supportingParty?: string;
  partyAbbreviation?: string;
  partySymbol?: string;
  influenceArea?: string;
  socialInfluencerScope?: 'booth' | 'ac' | null;
  isFamilyInfluencer?: boolean;
  isExternal?: boolean;
  influencedVotersCount: number;
  influencedVoters: Array<{
    id: string;
    name: string;
    englishName?: string;
    hindiName?: string;
    epicNo: string;
    mobile?: string;
    avatar?: string;
    boothNo?: string;
  }>;
}

interface InfluencerState {
  influencers: SocialInfluencer[];
  totalCount: number;
  socialCount: number;
  familyCount: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
}

const initialState: InfluencerState = {
  influencers: [],
  totalCount: 0,
  socialCount: 0,
  familyCount: 0,
  page: 1,
  totalPages: 1,
  hasMore: false,
  loading: false,
  loadingMore: false,
};

const influencersReducer = (state = initialState, action: any): InfluencerState => {
  switch (action.type) {
    case SET_INFLUENCERS_LOADING:
      return { ...state, loading: action.payload };
    case SET_INFLUENCERS_LOADING_MORE:
      return { ...state, loadingMore: action.payload };
    case SET_INFLUENCERS_LIST: {
      const payload = action.payload || {};
      const isAppend = Boolean(payload.append);
      const incoming: SocialInfluencer[] = payload.influencers || [];
      let influencers = incoming;

      if (isAppend) {
        const seen = new Set(
          state.influencers.map((item) => `${item.isExternal ? 'ext' : 'v'}:${item.id}`)
        );
        const uniqueNext = incoming.filter((item) => {
          const key = `${item.isExternal ? 'ext' : 'v'}:${item.id}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        influencers = [...state.influencers, ...uniqueNext];
      }

      const page = payload.page !== undefined ? Number(payload.page) : 1;
      const totalPages = payload.totalPages !== undefined ? Number(payload.totalPages) : 1;
      const hasMore =
        payload.hasMore !== undefined
          ? Boolean(payload.hasMore)
          : page < totalPages && incoming.length > 0;

      return {
        ...state,
        influencers,
        totalCount:
          payload.totalCount !== undefined
            ? Number(payload.totalCount)
            : isAppend
              ? state.totalCount
              : influencers.length,
        socialCount: influencers.filter((i) => Boolean(i.socialInfluencerScope)).length,
        familyCount: influencers.filter((i) => i.isFamilyInfluencer).length,
        page,
        totalPages,
        hasMore,
        loading: false,
        loadingMore: false,
      };
    }
    default:
      return state;
  }
};

export default influencersReducer;
