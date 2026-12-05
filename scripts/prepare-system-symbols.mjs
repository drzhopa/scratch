import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

if (process.platform === "darwin") {
  const symbols = execFileSync("swift", ["scripts/generate-system-symbols.swift"], {
    maxBuffer: 8 * 1024 * 1024,
  });
  writeFileSync("src/components/icons/system-symbols.json", symbols);
}
