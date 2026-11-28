import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { tokenStorage } from '../utils/tokenStorage';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser());
  const [token, setToken] = useState(() => tokenStorage.getToken());
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getToken()));

  const clearAuth = useCallback(() => {
    tokenStorage.clearSession();
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!tokenStorage.getToken()) {
      setLoading(false);
      return null;
    }
    try {
      // TODO [SPRING BOOT]: Validate current JWT token and retrieve fresh user profile | GET /api/users/me | request: Header Authorization: Bearer <token> | response: UserDto
      const profile = await userService.getMe();
      setUser(profile);
      tokenStorage.setUser(profile);
      return profile;
    } catch {
      clearAuth();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuth();
    };
    window.addEventListener('enroute:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('enroute:unauthorized', handleUnauthorized);
  }, [clearAuth]);

  const login = useCallback(async (credentials) => {
    // TODO [SPRING BOOT]: Authenticate user credentials and return JWT + user details | POST /api/auth/login | request: { email, password } | response: { token, refreshToken, user }
    const data = await authService.login(credentials);
    tokenStorage.setToken(data.token);
    if (data.refreshToken) {
      tokenStorage.setRefreshToken(data.refreshToken);
    }
    tokenStorage.setUser(data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    // TODO [SPRING BOOT]: Register user with selected role (DRIVER, PASSENGER, or BOTH) and issue JWT | POST /api/auth/register | request: { fullName, email, password, phone, role } | response: { token, refreshToken, user }
    const data = await authService.register(payload);
    if (data.token) {
      tokenStorage.setToken(data.token);
      if (data.refreshToken) {
        tokenStorage.setRefreshToken(data.refreshToken);
      }
      tokenStorage.setUser(data.user);
      setToken(data.token);
      setUser(data.user);
    }
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.getToken()) {
        // TODO [SPRING BOOT]: Revoke active refresh token / session on server logout | POST /api/auth/logout | request: {} | response: { message }
        await authService.logout();
      }
    } catch {
      // Clear local session regardless of server logout errors
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  /**
   * Checks whether current user holds one of the allowed roles.
   *
   * Role matrix (matches backend authorities):
   *   BOTH  -> grants PASSENGER, DRIVER and BOTH
   *   ADMIN -> grants ADMIN only
   *   PASSENGER / DRIVER -> grant only themselves
   *
   * TODO [SPRING BOOT]: The backend enforces the real role-based access control via
   *  @PreAuthorize("hasAnyRole('DRIVER','BOTH')") etc. | ALL protected endpoints |
   *  request: JWT claims/authorities | response: 403 Forbidden if role mismatch.
   *  This helper is UX-only and never a substitute for backend authorization.
   * @param {string[]} allowedRoles
   */
  const hasRole = useCallback(
    (allowedRoles) => {
      if (!user || !user.role) return false;
      if (!allowedRoles || allowedRoles.length === 0) return true;
      const userRole = String(user.role).toUpperCase();
      const allowed = allowedRoles.map((r) => r.toUpperCase());

      // ADMIN never inherits passenger/driver capabilities and vice-versa.
      if (userRole === 'ADMIN' || allowed.includes('ADMIN')) {
        return userRole === 'ADMIN' && allowed.includes('ADMIN');
      }
      if (userRole === 'BOTH') return true;
      return allowed.includes(userRole);
    },
    [user]
  );

  const isAdmin = useMemo(() => String(user?.role || '').toUpperCase() === 'ADMIN', [user]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      isAdmin,
      login,
      register,
      logout,
      refreshProfile,
      setUser: (updated) => {
        setUser(updated);
        tokenStorage.setUser(updated);
      },
      hasRole,
    }),
    [user, token, loading, isAdmin, login, register, logout, refreshProfile, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
