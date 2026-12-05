import {
  PrismaClient,
  RoleCode,
  MeasurementType,
  ScoringMethod,
  DocumentPolicy,
  PeriodType,
  PeriodStatus,
  BonusMode,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding MPMS database...");

  // 1. Roles
  const roleDefs: { code: RoleCode; name: string; nameBn: string; description: string }[] = [
    { code: "ADMIN", name: "Administrator", nameBn: "অ্যাডমিন", description: "Full system control & configuration" },
    { code: "DIRECTOR", name: "Director", nameBn: "ডিরেক্টর", description: "Approves research & strategic activities" },
    { code: "MODERATOR", name: "Moderator", nameBn: "মডারেটর", description: "Approves social media & content activities" },
    { code: "TREASURER", name: "Treasurer", nameBn: "কোষাধ্যক্ষ", description: "Approves donation & financial activities" },
    { code: "ORGANIZER", name: "Organizer", nameBn: "সংগঠক", description: "Approves event & outreach activities" },
    { code: "MEMBER", name: "Member", nameBn: "মেম্বার", description: "Submits activities & views own reports" },
  ];

  const rolesMap: Record<RoleCode, string> = {} as Record<RoleCode, string>;
  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, nameBn: r.nameBn, description: r.description },
      create: r,
    });
    rolesMap[r.code] = role.id;
  }

  // 2. System Settings
  await prisma.systemSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      organizationName: "Member Performance Management System",
      baseMaxScore: 100,
      bonusMode: BonusMode.OUTSIDE_BASE,
    },
  });

  // 3. Rating Bands (from Scoring Sheet)
  const existingBands = await prisma.ratingBand.count();
  if (existingBands === 0) {
    await prisma.ratingBand.createMany({
      data: [
        { label: "Outstanding", labelBn: "অসাধারণ", minScore: 85, maxScore: 100, color: "#10b981", sortOrder: 1 },
        { label: "Strong", labelBn: "দৃঢ়", minScore: 70, maxScore: 84.99, color: "#3b82f6", sortOrder: 2 },
        { label: "Average", labelBn: "মধ্যম", minScore: 50, maxScore: 69.99, color: "#f59e0b", sortOrder: 3 },
        { label: "Needs Improvement", labelBn: "উন্নয়ন প্রয়োজন", minScore: 0, maxScore: 49.99, color: "#ef4444", sortOrder: 4 },
      ],
    });
  }

  // 4. Users
  const adminPasswordHash = await bcrypt.hash("Admin@123!", 12);
  const memberPasswordHash = await bcrypt.hash("Member@123!", 12);

  const usersToSeed: {
    memberCode: string;
    name: string;
    email: string;
    area: string;
    passwordHash: string;
    roles: RoleCode[];
  }[] = [
    {
      memberCode: "MPMS-001",
      name: "System Admin",
      email: "admin@mpms.local",
      area: "Central",
      passwordHash: adminPasswordHash,
      roles: ["ADMIN", "MEMBER"],
    },
    {
      memberCode: "MPMS-002",
      name: "Director User",
      email: "director@mpms.local",
      area: "Central",
      passwordHash: memberPasswordHash,
      roles: ["DIRECTOR", "MEMBER"],
    },
    {
      memberCode: "MPMS-003",
      name: "Moderator User",
      email: "moderator@mpms.local",
      area: "Dhaka North",
      passwordHash: memberPasswordHash,
      roles: ["MODERATOR", "MEMBER"],
    },
    {
      memberCode: "MPMS-004",
      name: "Treasurer User",
      email: "treasurer@mpms.local",
      area: "Dhaka South",
      passwordHash: memberPasswordHash,
      roles: ["TREASURER", "MEMBER"],
    },
    {
      memberCode: "MPMS-005",
      name: "Organizer User",
      email: "organizer@mpms.local",
      area: "Chattogram",
      passwordHash: memberPasswordHash,
      roles: ["ORGANIZER", "MEMBER"],
    },
    {
      memberCode: "MPMS-101",
      name: "Tariqul Islam",
      email: "member1@mpms.local",
      area: "Dhaka North",
      passwordHash: memberPasswordHash,
      roles: ["MEMBER"],
    },
    {
      memberCode: "MPMS-102",
      name: "Mahmudul Hasan",
      email: "member2@mpms.local",
      area: "Dhaka South",
      passwordHash: memberPasswordHash,
      roles: ["MEMBER"],
    },
  ];

  for (const u of usersToSeed) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        memberCode: u.memberCode,
        name: u.name,
        email: u.email,
        area: u.area,
        passwordHash: u.passwordHash,
        isActive: true,
      },
    });
    for (const roleCode of u.roles) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: rolesMap[roleCode] } },
        update: {},
        create: { userId: user.id, roleId: rolesMap[roleCode] },
      });
    }
  }

  // 5. Scoring Periods
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const pad = (n: number) => String(n).padStart(2, "0");

  const currentCode = `${year}-${pad(month)}`;
  const prevDate = new Date(year, month - 2, 1);
  const prevCode = `${prevDate.getFullYear()}-${pad(prevDate.getMonth() + 1)}`;

  await prisma.scoringPeriod.upsert({
    where: { code: prevCode },
    update: {},
    create: {
      code: prevCode,
      name: `${prevDate.toLocaleString("en-US", { month: "long" })} ${prevDate.getFullYear()}`,
      nameBn: `${prevCode} মাস`,
      type: PeriodType.MONTHLY,
      startDate: new Date(prevDate.getFullYear(), prevDate.getMonth(), 1),
      endDate: new Date(prevDate.getFullYear(), prevDate.getMonth() + 1, 0, 23, 59, 59),
      status: PeriodStatus.OPEN,
    },
  });

  await prisma.scoringPeriod.upsert({
    where: { code: currentCode },
    update: {},
    create: {
      code: currentCode,
      name: `${now.toLocaleString("en-US", { month: "long" })} ${year}`,
      nameBn: `${currentCode} মাস (চলমান)`,
      type: PeriodType.MONTHLY,
      startDate: new Date(year, month - 1, 1),
      endDate: new Date(year, month, 0, 23, 59, 59),
      status: PeriodStatus.OPEN,
    },
  });

  // 6. Default Categories & Activities (from the KPI Scoring Sheet)
  interface SeedRule {
    measurementType: MeasurementType;
    scoringMethod: ScoringMethod;
    maxPoints: number;
    pointsPerUnit?: number;
    unitLabel?: string;
    maxCap: number;
    isBonus: boolean;
    documentPolicy: DocumentPolicy;
    approvalRequired: boolean;
    subItemsConfig?: { key: string; label: string; maxPoints: number }[];
  }
  interface SeedCategory {
    name: string;
    nameBn: string;
    description: string;
    maxPoints: number;
    sortOrder: number;
    activities: {
      name: string;
      nameBn: string;
      description: string;
      sortOrder: number;
      rule: SeedRule;
      approvers: RoleCode[];
    }[];
  }

  const existingCategories = await prisma.scoringCategory.count();
  if (existingCategories === 0) {
    const categoriesData: SeedCategory[] = [
      {
        name: "Personal Discipline",
        nameBn: "ব্যক্তিগত শৃঙ্খলা",
        description: "Daily personal habits and religious/family consistency",
        maxPoints: 20,
        sortOrder: 1,
        activities: [
          {
            name: "Daily Prayer",
            nameBn: "দৈনিক নামাজ / প্রার্থনা",
            description: "For Muslim 5 times/day consistency; for other religion, as per religious rule",
            sortOrder: 1,
            rule: {
              measurementType: MeasurementType.DAILY,
              scoringMethod: ScoringMethod.FIXED,
              maxPoints: 10,
              maxCap: 10,
              isBonus: false,
              documentPolicy: DocumentPolicy.DISABLED,
              approvalRequired: false,
            },
            approvers: [] as RoleCode[],
          },
          {
            name: "Physical Exercise",
            nameBn: "শারীরিক ব্যায়াম",
            description: "30 min/day",
            sortOrder: 2,
            rule: {
              measurementType: MeasurementType.DAILY,
              scoringMethod: ScoringMethod.FIXED,
              maxPoints: 5,
              maxCap: 5,
              isBonus: false,
              documentPolicy: DocumentPolicy.OPTIONAL,
              approvalRequired: false,
            },
            approvers: [] as RoleCode[],
          },
          {
            name: "Family Time",
            nameBn: "পরিবারকে সময় দেওয়া",
            description: "Meaningful time with family",
            sortOrder: 3,
            rule: {
              measurementType: MeasurementType.DAILY,
              scoringMethod: ScoringMethod.FIXED,
              maxPoints: 5,
              maxCap: 5,
              isBonus: false,
              documentPolicy: DocumentPolicy.DISABLED,
              approvalRequired: false,
            },
            approvers: [] as RoleCode[],
          },
        ],
      },
      {
        name: "Study & Intellectual Development",
        nameBn: "পড়াশোনা ও বুদ্ধিবৃত্তিক উন্নয়ন",
        description: "Reading, political/historical study, and NIRAT research participation",
        maxPoints: 20,
        sortOrder: 2,
        activities: [
          {
            name: "Study Books / Learning New Skill",
            nameBn: "বই পড়া / নতুন দক্ষতা অর্জন",
            description: "Minimum 30 min reading or learn new skill/day",
            sortOrder: 1,
            rule: {
              measurementType: MeasurementType.DAILY,
              scoringMethod: ScoringMethod.FIXED,
              maxPoints: 5,
              maxCap: 5,
              isBonus: false,
              documentPolicy: DocumentPolicy.OPTIONAL,
              approvalRequired: false,
            },
            approvers: [] as RoleCode[],
          },
          {
            name: "Political / Historical Study",
            nameBn: "রাজনৈতিক / ঐতিহাসিক অধ্যয়ন",
            description: "5 articles or chapters/weekly (1 point for each article)",
            sortOrder: 2,
            rule: {
              measurementType: MeasurementType.WEEKLY,
              scoringMethod: ScoringMethod.PER_UNIT,
              maxPoints: 5,
              pointsPerUnit: 1,
              unitLabel: "articles/chapters",
              maxCap: 5,
              isBonus: false,
              documentPolicy: DocumentPolicy.OPTIONAL,
              approvalRequired: true,
            },
            approvers: ["MODERATOR", "DIRECTOR"] as RoleCode[],
          },
          {
            name: "Participation in NIRAT Research Work",
            nameBn: "NIRAT গবেষণা কাজে অংশগ্রহণ",
            description: "Approved and scored by Director (Bonus)",
            sortOrder: 3,
            rule: {
              measurementType: MeasurementType.MONTHLY,
              scoringMethod: ScoringMethod.FIXED,
              maxPoints: 10,
              maxCap: 10,
              isBonus: true,
              documentPolicy: DocumentPolicy.REQUIRED,
              approvalRequired: true,
            },
            approvers: ["DIRECTOR"] as RoleCode[],
          },
        ],
      },
      {
        name: "Outreach / Invitation",
        nameBn: "দাওয়াত / জনসংযোগ",
        description: "Inviting new supporters and event invitations",
        maxPoints: 25,
        sortOrder: 3,
        activities: [
          {
            name: "Invite New Nationalist Supporters",
            nameBn: "নতুন জাতীয়তাবাদী সমর্থক যুক্ত করা",
            description: "5 people/week (4 points for each accepted person)",
            sortOrder: 1,
            rule: {
              measurementType: MeasurementType.WEEKLY,
              scoringMethod: ScoringMethod.PER_UNIT,
              maxPoints: 20,
              pointsPerUnit: 4,
              unitLabel: "accepted persons",
              maxCap: 20,
              isBonus: false,
              documentPolicy: DocumentPolicy.REQUIRED,
              approvalRequired: true,
            },
            approvers: ["ORGANIZER", "ADMIN"] as RoleCode[],
          },
          {
            name: "Event Invitation",
            nameBn: "ইভেন্ট আমন্ত্রণ",
            description: "Invite to meeting/program (1 point for each accepted person, approved by organizer - Bonus)",
            sortOrder: 2,
            rule: {
              measurementType: MeasurementType.MONTHLY,
              scoringMethod: ScoringMethod.PER_UNIT,
              maxPoints: 5,
              pointsPerUnit: 1,
              unitLabel: "accepted persons",
              maxCap: 5,
              isBonus: true,
              documentPolicy: DocumentPolicy.OPTIONAL,
              approvalRequired: true,
            },
            approvers: ["ORGANIZER"] as RoleCode[],
          },
        ],
      },
      {
        name: "Social Media Activity",
        nameBn: "সোশ্যাল মিডিয়া কার্যক্রম",
        description: "Political engagement, fact checking, content sharing, and Cyber Force content",
        maxPoints: 15,
        sortOrder: 4,
        activities: [
          {
            name: "Reaction to Political Posts",
            nameBn: "রাজনৈতিক পোস্টে রিঅ্যাকশন ও কমেন্ট",
            description: "Engage with posts (0.5 point for each positive reaction/comment up to 10/week)",
            sortOrder: 1,
            rule: {
              measurementType: MeasurementType.WEEKLY,
              scoringMethod: ScoringMethod.PER_UNIT,
              maxPoints: 5,
              pointsPerUnit: 0.5,
              unitLabel: "reactions/comments",
              maxCap: 5,
              isBonus: false,
              documentPolicy: DocumentPolicy.OPTIONAL,
              approvalRequired: true,
            },
            approvers: ["MODERATOR"] as RoleCode[],
          },
          {
            name: "Fact Checking / Counter Narrative",
            nameBn: "ফ্যাক্ট চেকিং / কাউন্টার ন্যারেটিভ",
            description: "Post against rumor & fake news on Self Timeline (3+2 split)",
            sortOrder: 2,
            rule: {
              measurementType: MeasurementType.WEEKLY,
              scoringMethod: ScoringMethod.SUB_ITEMS,
              maxPoints: 5,
              maxCap: 5,
              isBonus: false,
              documentPolicy: DocumentPolicy.REQUIRED,
              approvalRequired: true,
              subItemsConfig: [
                { key: "timeline_posts", label: "Self Timeline Fact-Check Posts", maxPoints: 3 },
                { key: "counter_narrative", label: "Counter Narrative / Verification", maxPoints: 2 },
              ],
            },
            approvers: ["MODERATOR"] as RoleCode[],
          },
          {
            name: "Share Organizational Content",
            nameBn: "সাংগঠনিক কন্টেন্ট শেয়ার",
            description: "Post/share relevant content (2+3 split)",
            sortOrder: 3,
            rule: {
              measurementType: MeasurementType.WEEKLY,
              scoringMethod: ScoringMethod.SUB_ITEMS,
              maxPoints: 5,
              maxCap: 5,
              isBonus: false,
              documentPolicy: DocumentPolicy.REQUIRED,
              approvalRequired: true,
              subItemsConfig: [
                { key: "base_shares", label: "Minimum 2 Weekly Shares", maxPoints: 2 },
                { key: "extra_reach", label: "Additional Quality Shares", maxPoints: 3 },
              ],
            },
            approvers: ["MODERATOR"] as RoleCode[],
          },
          {
            name: "Create Contents for Cyber Force",
            nameBn: "সাইবার ফোর্সের জন্য কন্টেন্ট তৈরি",
            description: "Create content and send to moderator (1 point for each quality content up to 5/week)",
            sortOrder: 4,
            rule: {
              measurementType: MeasurementType.WEEKLY,
              scoringMethod: ScoringMethod.PER_UNIT,
              maxPoints: 5,
              pointsPerUnit: 1,
              unitLabel: "contents",
              maxCap: 5,
              isBonus: false,
              documentPolicy: DocumentPolicy.REQUIRED,
              approvalRequired: true,
            },
            approvers: ["MODERATOR"] as RoleCode[],
          },
        ],
      },
      {
        name: "Organizational Work",
        nameBn: "সাংগঠনিক কাজ",
        description: "Meeting attendance, leadership role, and monthly donation",
        maxPoints: 20,
        sortOrder: 5,
        activities: [
          {
            name: "Meeting Attendance",
            nameBn: "সভায় উপস্থিতি",
            description: "Monthly/Weekly meeting (1.25 points for Weekly & 5 points for Monthly)",
            sortOrder: 1,
            rule: {
              measurementType: MeasurementType.MONTHLY,
              scoringMethod: ScoringMethod.SUB_ITEMS,
              maxPoints: 10,
              maxCap: 10,
              isBonus: false,
              documentPolicy: DocumentPolicy.OPTIONAL,
              approvalRequired: true,
              subItemsConfig: [
                { key: "weekly_meetings", label: "Weekly Meetings (up to 4 x 1.25)", maxPoints: 5 },
                { key: "monthly_meeting", label: "Monthly Meeting", maxPoints: 5 },
              ],
            },
            approvers: ["ORGANIZER", "ADMIN"] as RoleCode[],
          },
          {
            name: "Organizer / Speaker / Deputy Speaker",
            nameBn: "সংগঠক / বক্তা / সহ-বক্তা",
            description: "Monthly/Weekly meeting role (Bonus)",
            sortOrder: 2,
            rule: {
              measurementType: MeasurementType.MONTHLY,
              scoringMethod: ScoringMethod.FIXED,
              maxPoints: 5,
              maxCap: 5,
              isBonus: true,
              documentPolicy: DocumentPolicy.OPTIONAL,
              approvalRequired: true,
            },
            approvers: ["ORGANIZER", "DIRECTOR"] as RoleCode[],
          },
          {
            name: "Provide Donation",
            nameBn: "অনুদান প্রদান",
            description: "Monthly (Approved by the Treasurer)",
            sortOrder: 3,
            rule: {
              measurementType: MeasurementType.MONTHLY,
              scoringMethod: ScoringMethod.FIXED,
              maxPoints: 5,
              maxCap: 5,
              isBonus: false,
              documentPolicy: DocumentPolicy.REQUIRED,
              approvalRequired: true,
            },
            approvers: ["TREASURER"] as RoleCode[],
          },
        ],
      },
    ];

    for (const cat of categoriesData) {
      const createdCat = await prisma.scoringCategory.create({
        data: {
          name: cat.name,
          nameBn: cat.nameBn,
          description: cat.description,
          maxPoints: cat.maxPoints,
          sortOrder: cat.sortOrder,
          isActive: true,
        },
      });

      for (const act of cat.activities) {
        const createdAct = await prisma.activity.create({
          data: {
            categoryId: createdCat.id,
            name: act.name,
            nameBn: act.nameBn,
            description: act.description,
            sortOrder: act.sortOrder,
            isActive: true,
          },
        });

        await prisma.activityRule.create({
          data: {
            activityId: createdAct.id,
            version: 1,
            isCurrent: true,
            measurementType: act.rule.measurementType,
            scoringMethod: act.rule.scoringMethod,
            maxPoints: act.rule.maxPoints,
            pointsPerUnit: act.rule.pointsPerUnit ?? null,
            unitLabel: act.rule.unitLabel ?? null,
            maxCap: act.rule.maxCap,
            isBonus: act.rule.isBonus,
            documentPolicy: act.rule.documentPolicy,
            approvalRequired: act.rule.approvalRequired,
            subItemsConfig: act.rule.subItemsConfig ?? undefined,
          },
        });

        for (const roleCode of act.approvers) {
          await prisma.activityApproverRole.create({
            data: {
              activityId: createdAct.id,
              roleId: rolesMap[roleCode],
            },
          });
        }
      }
    }
  }

  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
