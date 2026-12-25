export const SET_FAMILY_HEADS = "SET_FAMILY_HEADS";
export const SET_FAMILY_MEMBERS = "SET_FAMILY_MEMBERS";
export const SET_FAMILY_LOADING = "SET_FAMILY_LOADING";
export const SET_FAMILY_LOADING_MORE = "SET_FAMILY_LOADING_MORE";

export interface FamilyGroup {
  familyId: string;
  headName: string;
  headLocalName?: string;
  headMobile: string;
  headEpic: string;
  headPhoto?: string;
  address?: string;
  totalMembers: number;
  members: Array<{
    id: string;
    name: string;
    engName?: string;
    relation: string;
    age: number;
    gender: string;
    epicNo: string;
    mobile?: string;
    avatar?: string;
    supportingParty?: string;
  }>;
}

interface FamilyState {
  families: FamilyGroup[];
  totalFamilies: number;
  totalMembers: number;
  searchQuery: string;
  page: number;
  totalPages: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
}

const initialState: FamilyState = {
  families: [],
  totalFamilies: 0,
  totalMembers: 0,
  searchQuery: '',
  page: 1,
  totalPages: 1,
  hasMore: false,
  loading: false,
  loadingMore: false,
};

const familyMappingReducer = (state = initialState, action: any): FamilyState => {
  switch (action.type) {
    case SET_FAMILY_LOADING:
      return { ...state, loading: action.payload };
    case SET_FAMILY_LOADING_MORE:
      return { ...state, loadingMore: action.payload };
    case SET_FAMILY_HEADS: {
      const payload = action.payload;
      const isAppend = Boolean(!Array.isArray(payload) && payload?.append);
      let incoming: FamilyGroup[] = [];
      let totalFamilies = state.totalFamilies;
      let totalMembers = state.totalMembers;
      let page = 1;
      let totalPages = 1;
      let hasMore = false;

      if (Array.isArray(payload)) {
        incoming = payload;
        totalFamilies = incoming.length;
        totalMembers = incoming.reduce(
          (sum, fam) => sum + Number(fam.totalMembers || fam.members?.length || 0),
          0
        );
      } else if (payload && typeof payload === 'object') {
        incoming = payload.families || [];
        totalFamilies =
          payload.totalFamilies !== undefined
            ? Number(payload.totalFamilies)
            : isAppend
              ? state.totalFamilies
              : incoming.length;
        totalMembers =
          payload.totalMembers !== undefined
            ? Number(payload.totalMembers)
            : isAppend
              ? state.totalMembers
              : incoming.reduce(
                  (sum, fam) => sum + Number(fam.totalMembers || fam.members?.length || 0),
                  0
                );
        page = payload.page !== undefined ? Number(payload.page) : 1;
        totalPages = payload.totalPages !== undefined ? Number(payload.totalPages) : 1;
        hasMore =
          payload.hasMore !== undefined
            ? Boolean(payload.hasMore)
            : page < totalPages && incoming.length > 0;
      }

      let families = incoming;
      if (isAppend) {
        const seen = new Set(state.families.map((fam) => String(fam.familyId)));
        const uniqueNext = incoming.filter((fam) => {
          const key = String(fam.familyId);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        families = [...state.families, ...uniqueNext];
      }

      return {
        ...state,
        families,
        totalFamilies,
        totalMembers,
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

export default familyMappingReducer;
