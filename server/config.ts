import path from "node:path";

function requiredInProduction(name: string, developmentFallback: string): string {
  const value = process.env[name]?.trim();

  if (value) {
    return value;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(`${name} 환경변수가 필요합니다.`);
  }

  return developmentFallback;
}

const portValue = Number(process.env.PORT ?? 3000);
const cookieSecureValue = process.env.COOKIE_SECURE?.trim().toLowerCase();

if (!Number.isInteger(portValue) || portValue < 1 || portValue > 65535) {
  throw new Error("PORT는 1~65535 사이의 정수여야 합니다.");
}

if (cookieSecureValue && !["true", "false"].includes(cookieSecureValue)) {
  throw new Error("COOKIE_SECURE는 true 또는 false여야 합니다.");
}

export const config = {
  port: portValue,
  host: process.env.HOST?.trim() || "0.0.0.0",
  loginId: requiredInProduction("APP_LOGIN_ID", "admin"),
  loginPassword: requiredInProduction("APP_LOGIN_PASSWORD", "change-me"),
  jwtSecret: requiredInProduction(
    "JWT_SECRET",
    "local-development-secret-change-before-production",
  ),
  databasePath: path.resolve(
    process.cwd(),
    process.env.DATABASE_PATH?.trim() || "./data/skill-notebook.db",
  ),
  isProduction: process.env.NODE_ENV === "production",
  cookieSecure: cookieSecureValue === "true",
};

if (config.jwtSecret.length < 32) {
  throw new Error("JWT_SECRET는 32자 이상이어야 합니다.");
}
