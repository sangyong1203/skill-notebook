import { apiRequest } from "../../lib/api";

export function getSession(): Promise<{ authenticated: boolean }> {
  return apiRequest("/api/auth/session");
}

export function login(id: string, password: string): Promise<{ authenticated: boolean }> {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ id, password }),
  });
}

export function logout(): Promise<{ authenticated: boolean }> {
  return apiRequest("/api/auth/logout", { method: "POST" });
}
