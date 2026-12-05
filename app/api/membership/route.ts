import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeAlgerianPhone } from "@/lib/utils/phone";
import {
  syncApplicationToGoogleSheets,
  type GoogleSheetsSyncSummary,
} from "@/lib/integrations/googleSheets";

export { normalizeAlgerianPhone };

const VALID_DEPARTMENTS = [
  "Peda",
  "Event",
  "Montage",
  "Design",
  "Sport",
  "Relation Intern et Extern",
];

function generateApplicationId(): string {
  const tsPart = Date.now().toString(36).toUpperCase();
  const randPart = Math.floor(Math.random() * 1296)
    .toString(36)
    .toUpperCase()
    .padStart(2, "0");
  return `NSC-${tsPart}${randPart}`;
}

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json(
          { success: false, error: "Invalid request payload." },
          { status: 400 }
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const { firstName, lastName, phone, email, departments } = body;

    // 1. Validation: First Name
    if (!firstName || typeof firstName !== "string" || firstName.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid first name (at least 2 characters)." },
        { status: 400 }
      );
    }

    // 2. Validation: Last Name
    if (!lastName || typeof lastName !== "string" || lastName.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid last name (at least 2 characters)." },
        { status: 400 }
      );
    }

    // 3. Validation & Canonical Normalization: Phone
    const canonicalPhone = normalizeAlgerianPhone(typeof phone === "string" ? phone : "");
    if (!canonicalPhone) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please enter a valid Algerian phone number (e.g., 0550 12 34 56 or +213 550 12 34 56).",
        },
        { status: 400 }
      );
    }

    // 4. Validation: Email
    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address format (e.g., name@example.com)." },
        { status: 400 }
      );
    }

    // 5. Validation: Department Selection (canonicalized and deduplicated)
    if (!Array.isArray(departments) || departments.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please select at least one department." },
        { status: 400 }
      );
    }

    const canonicalDepartments = Array.from(
      new Set(
        departments
          .map((d) =>
            typeof d === "string"
              ? VALID_DEPARTMENTS.find((valid) => valid.toLowerCase() === d.trim().toLowerCase())
              : undefined
          )
          .filter((d): d is string => Boolean(d))
      )
    );

    if (canonicalDepartments.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please select valid NSC departments." },
        { status: 400 }
      );
    }

    // Resolve matching Department database records
    const departmentRecords = await prisma.department.findMany({
      where: {
        name: { in: canonicalDepartments },
      },
    });

    if (departmentRecords.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please select valid NSC departments." },
        { status: 400 }
      );
    }

    // Order department names deterministically to match canonical selection order
    const orderedDepartmentNames = canonicalDepartments.filter((name) =>
      departmentRecords.some((rec) => rec.name === name)
    );

    // 6. Check for duplicate submissions in SQLite database (by normalized email or canonical phone)
    const existingApp = await prisma.application.findFirst({
      where: {
        OR: [
          { email: cleanEmail },
          { phone: canonicalPhone },
        ],
      },
    });

    if (existingApp) {
      return NextResponse.json(
        {
          success: false,
          error:
            "An application with this email or phone number has already been submitted. We will contact you soon!",
        },
        { status: 409 }
      );
    }

    // 7. Atomic Application Creation in SQLite (Primary Source of Truth)
    const applicationId = generateApplicationId();

    const newApplication = await prisma.$transaction(async (tx) => {
      return tx.application.create({
        data: {
          applicationId,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: canonicalPhone,
          email: cleanEmail,
          status: "PENDING",
          departmentsFormatted: orderedDepartmentNames.join(", "),
          sheetSyncStatus: "PENDING",
          sheetSyncAttempts: 0,
          departmentChoices: {
            create: departmentRecords.map((dept) => ({
              departmentId: dept.id,
            })),
          },
        },
      });
    });

    // 8. Synchronize saved application copy to Google Sheets (non-destructive if Sheets fails)
    let sheetsSync: GoogleSheetsSyncSummary;
    try {
      sheetsSync = await syncApplicationToGoogleSheets(newApplication.applicationId, {
        prismaClient: prisma,
      });
    } catch {
      sheetsSync = {
        status: "FAILED",
        syncedAt: null,
        duplicateSkipped: false,
        error: "Google Sheets synchronization could not be completed.",
      };
    }

    return NextResponse.json(
      {
        success: true,
        message: "Welcome to Natural Sciences Club! Your application has been successfully submitted.",
        data: {
          id: newApplication.applicationId,
          firstName: newApplication.firstName,
          lastName: newApplication.lastName,
          departments: orderedDepartmentNames,
          status: newApplication.status,
          sheetsSync,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("API error in /api/membership:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
