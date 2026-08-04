export interface IUser {
  id: string;
  name: string;
  email: string;
  accessLevel: {
    id: string;
    name: string;
    permissions: string[];
  };
}

export interface AuthState {
  user: IUser | null;
  token?: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
