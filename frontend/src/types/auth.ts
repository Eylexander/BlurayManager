export type UserRole = 'admin' | 'moderator' | 'user' | 'guest';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  settings: UserSettings;
  created_at: string;
}

export interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  language: 'en-US' | 'fr-FR';
  /** Base URL of the user's Jellyfin server, if linked */
  jellyfin_url?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
