export const LOG_IN = "LOG_IN";
export const LOG_OUT = "LOG_OUT";
export const SET_AUTH_LOADING = "SET_AUTH_LOADING";
export const SET_USER_PROFILE = "SET_USER_PROFILE";
export const SET_ACADEMIC_YEAR = "SET_ACADEMIC_YEAR";
export const SET_PARENT_PROFILE = "SET_PARENT_PROFILE";
export const SET_SELECTED_STUDENT_ID = "SET_SELECTED_STUDENT_ID";

const initialState = {
  token: null as string | null,
  role: null as string | null,
  user: null as any,
  parentData: null,
  academicYear: null,
  isLoggedIn: false,
  loading: false,
  selectedStudentId: null,
  access: null as any,
  linkedProfiles: [] as any[],
};

export const SET_ACCESS_CONFIG = "SET_ACCESS_CONFIG";
export const SET_LINKED_PROFILES = "SET_LINKED_PROFILES";

const authReducer = (state = initialState, action: any) => {
  switch (action.type) {
    case SET_AUTH_LOADING:
      return {
        ...state,
        loading: action.payload,
      };
    case LOG_IN:
      return {
        ...state,
        role: action.payload.role,
        user: action.payload.user,
        token: action.payload.token,
        access: action.payload.access,
        isLoggedIn: true,
      };
    case SET_USER_PROFILE:
      return {
        ...state,
        user: action.payload,
        role: action.payload?.role || state.role,
      };
    case SET_ACCESS_CONFIG:
      return {
        ...state,
        access: action.payload,
      };
    case SET_LINKED_PROFILES:
      return {
        ...state,
        linkedProfiles: Array.isArray(action.payload) ? action.payload : [],
      };
    case LOG_OUT:
      return {
        ...initialState,
        isLoggedIn: false,
        token: null,
        user: null,
        access: null,
        linkedProfiles: [],
      };
    default:
      return state;
  }
};

export default authReducer;
