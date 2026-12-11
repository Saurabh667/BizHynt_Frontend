


import { create } from "zustand";
import authService from "../services/authService";

const storedToken =
  localStorage.getItem("leadflow_token");

const persistAuthSession = (set, response) => {
  localStorage.setItem(
    "leadflow_token",
    response.token
  );

  set({
    user: response.user,
    token: response.token,
    loading: false,
    initialized: true,
  });

  return response;
};

const useAuthStore = create((set) => ({
  user: null,

  token: storedToken,

  loading: false,

  initialized: false,

  login: async (data) => {
    set({ loading: true });

    try {
      const response =
        await authService.login(data);

      return persistAuthSession(set, response);

    } catch (error) {
      set({
        loading: false,
        initialized: true,
      });

      throw error;
    }
  },

  googleLogin: async (credential) => {
    set({ loading: true });

    try {
      const response =
        await authService.googleLogin(credential);

      return persistAuthSession(set, response);

    } catch (error) {
      set({
        loading: false,
        initialized: true,
      });

      throw error;
    }
  },



  loadUser: async () => {
    const token =
      localStorage.getItem(
        "leadflow_token"
      );


    if (!token) {
      set({
        user: null,
        token: null,
        initialized: true,
      });

      return;
    }

    try {
      set({
        loading: true,
      });

      const response =
        await authService.getMe();

      set({
        user: response.user,
        token,
        loading: false,
        initialized: true,
      });

    } catch (error) {
      console.error(
        "Failed to load user:",
        error
      );

     
      localStorage.removeItem(
        "leadflow_token"
      );

      set({
        user: null,
        token: null,
        loading: false,
        initialized: true,
      });
    }
  },


  logout: () => {
    localStorage.removeItem(
      "leadflow_token"
    );

    set({
      user: null,
      token: null,
      initialized: true,
    });
  },
}));

export default useAuthStore;


if (typeof window !== "undefined") {
  window.addEventListener("leadflow:unauthorized", () => {
    useAuthStore.setState({ user: null, token: null, loading: false, initialized: true });
  });
}
