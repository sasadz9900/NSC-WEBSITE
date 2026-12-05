import fs from "node:fs";
import path from "node:path";
import { prisma } from "../lib/prisma";
import { retryFailedGoogleSheetsSyncs } from "../lib/integrations/googleSheets";

function loadEnvFileIfPresent(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadEnvFileIfPresent(path.join(process.cwd(), ".env"));
  loadEnvFileIfPresent(path.join(process.cwd(), ".env.local"));

  const includePending = process.argv.includes("--include-pending");

  console.log(
    `Retrying Google Sheets synchronization (${includePending ? "FAILED + PENDING" : "FAILED only"})...`
  );

  const summary = await retryFailedGoogleSheetsSyncs({
    prismaClient: prisma,
    includePending,
    limit: 100,
  });

  console.log("Sync retry summary:", {
    totalChecked: summary.totalChecked,
    synced: summary.synced,
    duplicateSkipped: summary.duplicateSkipped,
    failed: summary.failed,
    pending: summary.pending,
  });

  for (const item of summary.results) {
    console.log(
      ` - ${item.applicationId}: ${item.status}${item.duplicateSkipped ? " (duplicate skipped)" : ""}${item.error ? ` — ${item.error}` : ""}`
    );
  }

  if (summary.failed > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error("Failed to execute Sheets retry script:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
