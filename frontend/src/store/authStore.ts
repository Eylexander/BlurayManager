import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import Cookies from 'js-cookie';
import type { AuthResponse, User, UserSettings } from '@/types/auth';
import { apiClient } from '@/lib/api-client';
import { clearCollectionCache } from '@/lib/collection-cache';

// Migrate legacy short locale codes (e.g. "en", "fr") to full BCP-47 tags
const LOCALE_MAP: Record<string, string> = {
  'en': 'en-US',
  'fr': 'fr-FR',
};
const normalizeLocale = (lang: string) => (LOCALE_MAP[lang] ?? lang) as UserSettings['language'];

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  viewMode: 'grid' | 'list';
  login: (identifier: string, password: string) => Promise<{ languageChanged: boolean }>;
  register: (username: string, email: string, password: string) => Promise<{ languageChanged: boolean }>;
  logout: () => void;
  updateUser: (user: User) => void;
  checkAuth: () => Promise<void>;
  setTheme: (theme: 'light' | 'dark' | 'system') => Promise<void>;
  setLanguage: (language: 'en-US' | 'fr-FR') => Promise<void>;
  setViewMode: (viewMode: 'grid' | 'list') => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => {
      // Stores a fresh session and mirrors the user's preferences into the
      // cookies the server-rendered layout reads. languageChanged tells the
      // caller to reload so the new locale's messages load.
      const startSession = (response: AuthResponse) => {
        Cookies.set('auth_token', response.token, { expires: 7, sameSite: 'lax' });

        let languageChanged = false;
        const settings = response.user.settings;
        if (settings?.language) {
          settings.language = normalizeLocale(settings.language);
          if (settings.language !== get().user?.settings?.language) {
            languageChanged = true;
            Cookies.set('locale', settings.language, { expires: 365 });
          }
        }
        if (settings?.theme) {
          Cookies.set('theme', settings.theme, { expires: 365 });
        }

        set({ user: response.user, token: response.token, isAuthenticated: true });
        return { languageChanged };
      };

      return {
        user: null,
        token: null,
        isAuthenticated: false,
        viewMode: 'grid',

        login: async (identifier: string, password: string) =>
          startSession(await apiClient.login(identifier, password)),

        register: async (username: string, email: string, password: string) =>
          startSession(await apiClient.register(username, email, password)),

        logout: () => {
          Cookies.remove('auth_token');
          clearCollectionCache();
          set({ user: null, token: null, isAuthenticated: false });
        },

        updateUser: (user: User) => {
          set({ user });
        },

        checkAuth: async () => {
          const token = Cookies.get('auth_token');
        
          if (token) {
            try {
              const user = await apiClient.getCurrentUser();
            
              if (user.settings?.theme) {
                Cookies.set('theme', user.settings.theme, { expires: 365 });
              }
            
              if (user.settings?.language) {
                const normalizedLocale = normalizeLocale(user.settings.language);
                Cookies.set('locale', normalizedLocale, { expires: 365 });
                user.settings.language = normalizedLocale;
              }
            
              set({ user, token, isAuthenticated: true });
            } catch (error) {
              console.error('[AuthStore] CheckAuth failed:', error);
              Cookies.remove('auth_token');
              set({ user: null, token: null, isAuthenticated: false });
            }
          } else {
            set({ user: null, token: null, isAuthenticated: false });
          }
        },

        setTheme: async (theme: 'light' | 'dark' | 'system') => {
          const user = get().user;
          if (!user) return;
        
          try {
            await apiClient.updateUserSettings({
              theme,
              language: user.settings.language,
            });
          
            const updatedUser = {
              ...user,
              settings: {
                ...user.settings,
                theme,
              },
            };
          
            set({ user: updatedUser });
            Cookies.set('theme', theme, { expires: 365 });
          } catch (error) {
            console.error('[AuthStore] Failed to update theme:', error);
            throw error;
          }
        },

        setLanguage: async (language: 'en-US' | 'fr-FR') => {
          const user = get().user;
          if (!user) return;
        
          try {
            await apiClient.updateUserSettings({
              theme: user.settings.theme,
              language,
            });
          
            const updatedUser = {
              ...user,
              settings: {
                ...user.settings,
                language,
              },
            };
          
            set({ user: updatedUser });
            Cookies.set('locale', language, { expires: 365 });
          } catch (error) {
            console.error('[AuthStore] Failed to update language:', error);
            throw error;
          }
        },

        setViewMode: (viewMode: 'grid' | 'list') => {
          set({ viewMode });
          Cookies.set('viewMode', viewMode, { expires: 365 });
        },
      };
    },
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user, 
        token: state.token, 
        isAuthenticated: state.isAuthenticated,
        viewMode: state.viewMode,
      }),
      skipHydration: false,
    }
  )
);
