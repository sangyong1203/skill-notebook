import { spawn } from "node:child_process";

const npmCliPath = process.env.npm_execpath;

if (!npmCliPath) {
  throw new Error("npm 실행 경로를 찾을 수 없습니다. npm run dev로 실행해 주세요.");
}

const children = [
  spawn(process.execPath, [npmCliPath, "run", "dev:server"], { stdio: "inherit" }),
  spawn(process.execPath, [npmCliPath, "run", "dev:client"], { stdio: "inherit" }),
];

function stopChildren(signal) {
  for (const child of children) {
    child.kill(signal);
  }
}

process.on("SIGINT", () => {
  stopChildren("SIGINT");
  process.exit(0);
});

process.on("SIGTERM", () => {
  stopChildren("SIGTERM");
  process.exit(0);
});

for (const child of children) {
  child.on("exit", (code) => {
    if (code && code !== 0) {
      stopChildren("SIGTERM");
      process.exit(code);
    }
  });
}
