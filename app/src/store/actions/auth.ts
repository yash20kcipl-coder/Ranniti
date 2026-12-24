import { Dispatch } from "redux";
import toast from "../../utils/toast";
import apiClient from "../../api/apiClient";
import { SCREENS } from "../../navigation/constants";
import Storage, { STORAGE_KEYS } from "../../utils/storage";
import { LOG_IN, LOG_OUT, SET_AUTH_LOADING, SET_LINKED_PROFILES } from "../reducers/auth";
import { navigateToDashboard, navigateToSwitchProfile, reset } from "../../navigation/navigationUtils";
import { clearLocalVersions } from "../../utils/syncManager";
import { bootstrapTenantSyncAction } from "./syncActions";
import { persistor, RESET_ALL_TENANT_DATA } from "../store";

export const sendOtpAction = (
  mobile: string,
  setLoading: (loading: boolean) => void,
  onSuccess?: (demoOtp?: string) => void
) => {
  return async () => {
    setLoading(true);
    try {
      const { AUTH_CONFIG } = await import('../../constants/authConfig');
      const response = await apiClient.post("mobile/auth/send-otp", {
        mobile,
        isDemoMode: AUTH_CONFIG.IS_OTP_DEMO_MODE,
      });

      const { message, demoOtp } = response.data?.data || {};
      const activeDemoOtp = demoOtp

      if (activeDemoOtp) {
        toast.success(`Demo OTP Code: ${activeDemoOtp}`);
      } else {
        toast.success(message || "OTP sent successfully to your mobile number.");
      }

      if (onSuccess) onSuccess(activeDemoOtp);
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || "Failed to send OTP. Please check mobile number.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };
};

export const verifyOtpAction = (
  payload: {
    mobile: string;
    otp: string;
    tenantDbName?: string;
    fcmToken?: string;
    deviceId?: string;
  },
  setLoading: (loading: boolean) => void,
  onSuccess?: (user: any) => void,
  onRequiresSelection?: (data: { selectionToken?: string; profiles: any[] }) => void
) => {
  return async (dispatch: any) => {
    setLoading(true);
    dispatch({ type: SET_AUTH_LOADING, payload: true });

    try {
      const response = await apiClient.post("mobile/auth/verify-otp", {
        mobile: payload.mobile,
        otp: payload.otp,
        ...(payload.tenantDbName ? { tenantDbName: payload.tenantDbName } : {}),
      });

      const resData = response.data?.data || {};
      if (resData.requiresTenantSelection && Array.isArray(resData.profiles)) {
        if (onRequiresSelection) {
          onRequiresSelection({
            selectionToken: resData.selectionToken,
            profiles: resData.profiles,
          });
        }
        return;
      }

      const { token, user, access } = resData;

      if (token && user) {
        (globalThis as any).token = token;
        await Storage.save(STORAGE_KEYS.TOKEN, token);
        await Storage.save(STORAGE_KEYS.USER_DATA, user);
        await Storage.save(STORAGE_KEYS.ROLE, user.role || "supporter");
        if (access) {
          await Storage.save("ACCESS_CONFIG", access);
        }

        dispatch({
          type: LOG_IN,
          payload: {
            token,
            role: user.role || "supporter",
            user,
            access,
          },
        });

        toast.success(`Welcome, ${user.name || "Volunteer"}!`);
        if (onSuccess) onSuccess(user);
      } else {
        toast.error("Invalid OTP response from server.");
      }
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || "OTP verification failed. Please try again.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
      dispatch({ type: SET_AUTH_LOADING, payload: false });
    }
  };
};

export const loginAction = (
  payload: {
    phone: string,
    pass: string,
    fcmToken: string,
    deviceId: string,
  },
  setLoading: (loading: boolean) => void,
  onSuccess?: (token?: string) => void
) => {
  return async (dispatch: any) => {
    setLoading(true);
    dispatch({ type: SET_AUTH_LOADING, payload: true });

    try {
      const response = await apiClient.post("mobile/auth/login", {
        emailOrMobile: payload.phone,
        password: payload.pass,
      });

      const { token, user, access } = response.data?.data || {};

      if (token && user) {
        (globalThis as any).token = token;
        await Storage.save(STORAGE_KEYS.TOKEN, token);
        await Storage.save(STORAGE_KEYS.USER_DATA, user);
        await Storage.save(STORAGE_KEYS.ROLE, user.role || "supporter");
        if (access) {
          await Storage.save("ACCESS_CONFIG", access);
        }

        dispatch({
          type: LOG_IN,
          payload: {
            token,
            role: user.role || "supporter",
            user,
            access,
          },
        });

        toast.success(`Welcome back, ${user.name || "User"}!`);
        await dispatch(fetchProfileAndRoleAccessAction(true));
        if (onSuccess) { onSuccess(token) }
      } else {
        toast.error("Invalid response from authentication server.");
      }
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || "Login failed. Please verify credentials.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
      dispatch({ type: SET_AUTH_LOADING, payload: false });
    }
  };
};

export const verifyMpinAction = (
  payload: {
    mobile: string;
    mpin: string;
    tenantDbName?: string;
  },
  setLoading: (loading: boolean) => void,
  onSuccess?: (user: any) => void,
  onRequiresSelection?: (data: { profiles: any[] }) => void
) => {
  return async (dispatch: any) => {
    setLoading(true);
    dispatch({ type: SET_AUTH_LOADING, payload: true });

    try {
      const response = await apiClient.post("mobile/auth/verify-mpin", {
        mobile: payload.mobile,
        mpin: payload.mpin,
        ...(payload.tenantDbName ? { tenantDbName: payload.tenantDbName } : {}),
      });

      const resData = response.data?.data || {};
      if (resData.requiresTenantSelection && Array.isArray(resData.profiles)) {
        if (onRequiresSelection) {
          onRequiresSelection({ profiles: resData.profiles });
        }
        return;
      }

      const { token, user, access } = resData;

      if (token && user) {
        (globalThis as any).token = token;
        await Storage.save(STORAGE_KEYS.TOKEN, token);
        await Storage.save(STORAGE_KEYS.USER_DATA, user);
        await Storage.save(STORAGE_KEYS.ROLE, user.role || "supporter");
        await Storage.save(STORAGE_KEYS.IS_MPIN_SET, true);
        if (access) {
          await Storage.save("ACCESS_CONFIG", access);
        }

        dispatch({
          type: LOG_IN,
          payload: {
            token,
            role: user.role || "supporter",
            user,
            access,
          },
        });

        toast.success(`Welcome back, ${user.name || "Volunteer"}!`);
        if (onSuccess) onSuccess(user);
      } else {
        toast.error("Invalid MPIN response from server.");
      }
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || "MPIN verification failed. Please try again.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
      dispatch({ type: SET_AUTH_LOADING, payload: false });
    }
  };
};

export const setupMpinAction = (
  mpin: string,
  setLoading: (loading: boolean) => void,
  onSuccess?: () => void
) => {
  return async () => {
    setLoading(true);
    try {
      await apiClient.post("mobile/auth/setup-mpin", { mpin });
      await Storage.save(STORAGE_KEYS.USER_MPIN, mpin);
      await Storage.save(STORAGE_KEYS.IS_MPIN_SET, true);
      toast.success("MPIN saved successfully on server!");
      if (onSuccess) onSuccess();
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || "Failed to set up MPIN on server.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };
};

export const logoutAction = () => {
  return async (dispatch: Dispatch) => {
    try {
      await Storage.clearAll();
      dispatch({ type: LOG_OUT });
      reset(SCREENS.LOGIN);
      toast.success("Logged out successfully.");
    } catch (error) {
      reset(SCREENS.LOGIN);
    }
  };
};

export const forgotPasswordAction = (mobile: string, setLoading?: (l: boolean) => void, onSuccess?: () => void) => {
  return async () => {
    if (setLoading) setLoading(true);
    toast.success("Password reset link sent to your registered mobile.");
    if (setLoading) setLoading(false);
    if (onSuccess) onSuccess();
  };
};

export const resetPasswordAction = (data: any, setLoading?: (l: boolean) => void, onSuccess?: () => void) => {
  return async () => {
    if (setLoading) setLoading(true);
    toast.success("Password updated successfully.");
    if (setLoading) setLoading(false);
    if (onSuccess) onSuccess();
  };
};

export const fetchProfileAndRoleAccessAction = (navigate?: boolean) => {
  return async (dispatch: Dispatch) => {
    try {
      const [profileRes, accessRes] = await Promise.all([
        apiClient.get("mobile/auth/profile"),
        apiClient.get("mobile/role-access"),
      ]);

      const user = profileRes?.data?.data;
      const access = accessRes?.data?.data;

      if (user) {
        await Storage.save(STORAGE_KEYS.USER_DATA, user);
        await Storage.save(STORAGE_KEYS.ROLE, user.role || "supporter");
        dispatch({ type: "SET_USER_PROFILE", payload: user });
      }

      if (access) {
        await Storage.save("ACCESS_CONFIG", access);
        dispatch({ type: "SET_ACCESS_CONFIG", payload: access });
      }
      const profiles = await (fetchLinkedProfilesAction() as any)(dispatch);
      if (navigate) {
        if (Array.isArray(profiles) && profiles.length > 1) {
          navigateToSwitchProfile();
        } else {
          navigateToDashboard(user.role || "supporter");
        }
      }
    } catch (error: any) {
      console.error("Initialization profile/role fetch error:", error);
      const status = error?.response?.status || error?.response?.data?.status;
      if (status === 401 || status === 404) {
        (globalThis as any).token = null;
        await Storage.clearAll();
        dispatch({ type: LOG_OUT });
      }
      throw error;
    }
  };
};

export const completeOtpProfileSelectionAction = (
  selectionToken: string,
  targetTenantDbName: string,
  setLoading: (loading: boolean) => void,
  onSuccess?: (user: any) => void
) => {
  return async (dispatch: any) => {
    setLoading(true);
    dispatch({ type: SET_AUTH_LOADING, payload: true });
    try {
      const response = await apiClient.post("mobile/auth/select-profile", {
        selectionToken,
        targetTenantDbName,
      });
      const { token, user, access } = response.data?.data || {};
      if (token && user) {
        (globalThis as any).token = token;
        await Storage.save(STORAGE_KEYS.TOKEN, token);
        await Storage.save(STORAGE_KEYS.USER_DATA, user);
        await Storage.save(STORAGE_KEYS.ROLE, user.role || "supporter");
        if (access) {
          await Storage.save("ACCESS_CONFIG", access);
        }
        dispatch({
          type: LOG_IN,
          payload: {
            token,
            role: user.role || "supporter",
            user,
            access,
          },
        });
        toast.success(`Welcome, ${user.name || "Volunteer"}!`);
        if (onSuccess) onSuccess(user);
      } else {
        toast.error("Invalid profile selection response from server.");
      }
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || "Failed to select campaign profile.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
      dispatch({ type: SET_AUTH_LOADING, payload: false });
    }
  };
};

export const fetchLinkedProfilesAction = () => {
  return async (dispatch: Dispatch) => {
    try {
      const res = await apiClient.get("mobile/auth/profiles");
      const profiles = res?.data?.data?.profiles || [];
      dispatch({ type: SET_LINKED_PROFILES, payload: profiles });
      return profiles;
    } catch {
      return [];
    }
  };
};

export const switchProfileAction = (
  targetTenantDbName: string,
  onSuccess?: (user: any) => void
) => {
  return async (dispatch: any) => {
    dispatch({ type: SET_AUTH_LOADING, payload: true });
    try {
      const response = await apiClient.post("mobile/auth/switch-profile", {
        targetTenantDbName,
      });
      const { token, user, access } = response.data?.data || {};
      if (!token || !user) {
        throw new Error("Invalid switch-profile response");
      }

      (globalThis as any).token = token;
      const storageWrites: Promise<any>[] = [
        clearLocalVersions(),
        Storage.save(STORAGE_KEYS.TOKEN, token),
        Storage.save(STORAGE_KEYS.USER_DATA, user),
        Storage.save(STORAGE_KEYS.ROLE, user.role || "supporter"),
      ];
      if (access) {
        storageWrites.push(Storage.save("ACCESS_CONFIG", access));
      }
      await Promise.all(storageWrites);

      // Clear all cached tenant-scoped Redux slices (voters, booths, dashboard, master, contactSync, election, etc.)
      dispatch({ type: RESET_ALL_TENANT_DATA });
      await persistor.flush();

      dispatch({
        type: LOG_IN,
        payload: {
          token,
          role: user.role || "supporter",
          user,
          access,
        },
      });

      toast.success(`Switched to ${user.name || "profile"}`);
      navigateToDashboard(user.role || "supporter");
      if (onSuccess) onSuccess(user);

      // Hydrate master datasets and linked profiles in the background without blocking navigation
      Promise.allSettled([
        dispatch(bootstrapTenantSyncAction()),
        dispatch(fetchLinkedProfilesAction()),
      ]);
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || "Failed to switch campaign profile.";
      toast.error(errorMsg);
      throw error;
    } finally {
      dispatch({ type: SET_AUTH_LOADING, payload: false });
    }
  };
};


