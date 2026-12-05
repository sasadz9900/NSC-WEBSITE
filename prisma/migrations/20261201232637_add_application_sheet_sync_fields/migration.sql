-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Application" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "applicationId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "submittedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" DATETIME,
    "reviewedById" TEXT,
    "rejectionReason" TEXT,
    "internalNotes" TEXT,
    "departmentsFormatted" TEXT,
    "sheetSyncStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "sheetSyncedAt" DATETIME,
    "sheetSyncError" TEXT,
    "sheetSyncAttempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Application_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "AdminUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Application" ("applicationId", "createdAt", "departmentsFormatted", "email", "firstName", "id", "internalNotes", "lastName", "phone", "rejectionReason", "reviewedAt", "reviewedById", "status", "submittedAt", "updatedAt") SELECT "applicationId", "createdAt", "departmentsFormatted", "email", "firstName", "id", "internalNotes", "lastName", "phone", "rejectionReason", "reviewedAt", "reviewedById", "status", "submittedAt", "updatedAt" FROM "Application";
DROP TABLE "Application";
ALTER TABLE "new_Application" RENAME TO "Application";
CREATE UNIQUE INDEX "Application_applicationId_key" ON "Application"("applicationId");
CREATE INDEX "Application_applicationId_idx" ON "Application"("applicationId");
CREATE INDEX "Application_email_idx" ON "Application"("email");
CREATE INDEX "Application_phone_idx" ON "Application"("phone");
CREATE INDEX "Application_status_idx" ON "Application"("status");
CREATE INDEX "Application_sheetSyncStatus_idx" ON "Application"("sheetSyncStatus");
CREATE INDEX "Application_submittedAt_idx" ON "Application"("submittedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
