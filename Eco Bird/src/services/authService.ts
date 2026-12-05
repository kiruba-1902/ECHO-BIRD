export interface AuthResponse {
  ok: boolean;
  message: string;
}

const API_BASE_URL = import.meta.env.VITE_ECOBIRD_API_URL?.replace(/\/$/, "") || "";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

/**
 * Prepared authentication & Google OAuth service boundary.
 * Connects to a real FastAPI / OAuth2 backend when VITE_ECOBIRD_API_URL is configured.
 */
export async function loginWithEmail(payload: {
  email: string;
  password: string;
  rememberMe: boolean;
}): Promise<AuthResponse> {
  if (!API_BASE_URL) {
    return {
      ok: false,
      message:
        "Authentication backend is not connected. Configure VITE_ECOBIRD_API_URL to enable live sign-in.",
    };
  }

  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { detail?: string; message?: string };
    if (!res.ok) {
      return {
        ok: false,
        message: data.detail || data.message || "Invalid email or password.",
      };
    }
    return { ok: true, message: data.message || "Signed in successfully." };
  } catch {
    return {
      ok: false,
      message: "Unable to reach the authentication server. Please verify your backend connection.",
    };
  }
}

export async function registerAccount(payload: {
  fullName: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  if (!API_BASE_URL) {
    return {
      ok: false,
      message:
        "Registration backend is not connected. Configure VITE_ECOBIRD_API_URL to create accounts.",
    };
  }

  try {
    const res = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { detail?: string; message?: string };
    if (!res.ok) {
      return {
        ok: false,
        message: data.detail || data.message || "Unable to create account.",
      };
    }
    return { ok: true, message: data.message || "Account created successfully." };
  } catch {
    return {
      ok: false,
      message: "Unable to reach the registration server. Please try again later.",
    };
  }
}

export async function requestPasswordReset(email: string): Promise<AuthResponse> {
  if (!API_BASE_URL) {
    return {
      ok: false,
      message:
        "Password reset service is not connected. Configure VITE_ECOBIRD_API_URL to send reset emails.",
    };
  }

  try {
    const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = (await res.json().catch(() => ({}))) as { detail?: string; message?: string };
    if (!res.ok) {
      return {
        ok: false,
        message: data.detail || data.message || "Failed to send reset link.",
      };
    }
    return {
      ok: true,
      message: data.message || "Password reset instructions have been sent to your email.",
    };
  } catch {
    return {
      ok: false,
      message: "Unable to reach the password recovery service.",
    };
  }
}

export function initiateGoogleOAuth(): AuthResponse {
  if (API_BASE_URL) {
    window.location.assign(`${API_BASE_URL}/auth/google/login`);
    return { ok: true, message: "Redirecting to Google OAuth..." };
  }

  if (GOOGLE_CLIENT_ID) {
    const redirectUri = encodeURIComponent(`${window.location.origin}/auth/google/callback`);
    const scope = encodeURIComponent("openid email profile");
    window.location.assign(
      `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
        GOOGLE_CLIENT_ID
      )}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}`
    );
    return { ok: true, message: "Redirecting to Google Sign-In..." };
  }

  return {
    ok: false,
    message:
      "Google OAuth is prepared but not configured. Set VITE_GOOGLE_CLIENT_ID or VITE_ECOBIRD_API_URL to enable Google Sign-In.",
  };
}
