import { PrismaClient, ParcelStatus } from "@prisma/client";

const prisma = new PrismaClient();

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

const SAMPLE_PARCELS: Array<{
  trackingNumber: string;
  carrierCode: string;
  currentStatus: ParcelStatus;
  isDelivered: boolean;
  lastSyncedHoursAgo: number;
  events: Array<{
    status: ParcelStatus;
    description: string;
    location: string | null;
    hoursAgo: number;
  }>;
}> = [
  {
    trackingNumber: "EF123456789TH",
    carrierCode: "THAILAND_POST",
    currentStatus: ParcelStatus.DELIVERED,
    isDelivered: true,
    lastSyncedHoursAgo: 3,
    events: [
      { status: ParcelStatus.DELIVERED, description: "นำจ่ายสำเร็จ (ผู้รับได้รับสิ่งของแล้ว)", location: "ปณ.ลาดพร้าว", hoursAgo: 3 },
      { status: ParcelStatus.OUT_FOR_DELIVERY, description: "อยู่ระหว่างการนำจ่าย", location: "ปณ.ลาดพร้าว", hoursAgo: 6 },
      { status: ParcelStatus.IN_TRANSIT, description: "ออกจากศูนย์คัดแยก", location: "ศป.หลักสี่", hoursAgo: 18 },
      { status: ParcelStatus.INFO_RECEIVED, description: "รับฝากสิ่งของ", location: "ปณ.เชียงใหม่", hoursAgo: 30 },
    ],
  },
  {
    trackingNumber: "TH01234567890A",
    carrierCode: "FLASH",
    currentStatus: ParcelStatus.IN_TRANSIT,
    isDelivered: false,
    lastSyncedHoursAgo: 0.5,
    events: [
      { status: ParcelStatus.IN_TRANSIT, description: "พัสดุถึงศูนย์กระจายสินค้า", location: "วังน้อย ฮับ", hoursAgo: 1 },
      { status: ParcelStatus.INFO_RECEIVED, description: "เข้ารับพัสดุเรียบร้อย", location: "สาขาบางเขน", hoursAgo: 10 },
    ],
  },
  {
    trackingNumber: "SPXTH0492817364",
    carrierCode: "SPX",
    currentStatus: ParcelStatus.OUT_FOR_DELIVERY,
    isDelivered: false,
    lastSyncedHoursAgo: 0.2,
    events: [
      { status: ParcelStatus.OUT_FOR_DELIVERY, description: "พนักงานกำลังนำส่งพัสดุ", location: "คลังบางกะปิ", hoursAgo: 0.5 },
      { status: ParcelStatus.IN_TRANSIT, description: "พัสดุออกจากศูนย์คัดแยก", location: "SOC สมุทรปราการ", hoursAgo: 7 },
    ],
  },
  {
    trackingNumber: "829104551234",
    carrierCode: "JNT",
    currentStatus: ParcelStatus.EXCEPTION,
    isDelivered: false,
    lastSyncedHoursAgo: 2,
    events: [
      { status: ParcelStatus.EXCEPTION, description: "ติดต่อผู้รับไม่ได้ จะนำส่งใหม่ในวันถัดไป", location: "สาขาห้วยขวาง", hoursAgo: 2 },
      { status: ParcelStatus.OUT_FOR_DELIVERY, description: "กำลังนำจ่ายพัสดุ", location: "สาขาห้วยขวาง", hoursAgo: 5 },
    ],
  },
  {
    trackingNumber: "KEX1234567890",
    carrierCode: "KEX",
    currentStatus: ParcelStatus.INFO_RECEIVED,
    isDelivered: false,
    lastSyncedHoursAgo: 1,
    events: [
      { status: ParcelStatus.INFO_RECEIVED, description: "สร้างใบนำส่งเรียบร้อย รอเข้ารับพัสดุ", location: "กรุงเทพมหานคร", hoursAgo: 1 },
    ],
  },
  {
    trackingNumber: "UNKNOWN998877",
    carrierCode: "UNKNOWN",
    currentStatus: ParcelStatus.UNKNOWN,
    isDelivered: false,
    lastSyncedHoursAgo: 4,
    events: [],
  },
];

async function main() {
  console.log("Seeding Mee9 database...");

  for (const parcelData of SAMPLE_PARCELS) {
    const parcel = await prisma.parcel.upsert({
      where: { trackingNumber: parcelData.trackingNumber },
      update: {
        carrierCode: parcelData.carrierCode,
        currentStatus: parcelData.currentStatus,
        isDelivered: parcelData.isDelivered,
        lastSyncedAt: hoursAgo(parcelData.lastSyncedHoursAgo),
        rawPayload: { seeded: true, carrier: parcelData.carrierCode },
      },
      create: {
        trackingNumber: parcelData.trackingNumber,
        carrierCode: parcelData.carrierCode,
        currentStatus: parcelData.currentStatus,
        isDelivered: parcelData.isDelivered,
        lastSyncedAt: hoursAgo(parcelData.lastSyncedHoursAgo),
        rawPayload: { seeded: true, carrier: parcelData.carrierCode },
      },
    });

    await prisma.trackingEvent.deleteMany({ where: { parcelId: parcel.id } });
    if (parcelData.events.length > 0) {
      await prisma.trackingEvent.createMany({
        data: parcelData.events.map((event) => ({
          parcelId: parcel.id,
          status: event.status,
          description: event.description,
          location: event.location,
          occurredAt: hoursAgo(event.hoursAgo),
        })),
      });
    }
  }

  const periodStart = new Date();
  periodStart.setUTCDate(1);
  periodStart.setUTCHours(0, 0, 0, 0);

  const quotas = [
    { providerName: "THAILAND_POST", monthlyLimit: 1000, monthlyUsed: 420 },
    { providerName: "AGGREGATOR", monthlyLimit: 500, monthlyUsed: 415 },
  ];

  for (const quota of quotas) {
    await prisma.providerQuota.upsert({
      where: { providerName: quota.providerName },
      update: {
        monthlyLimit: quota.monthlyLimit,
        monthlyUsed: quota.monthlyUsed,
        periodStart,
      },
      create: {
        providerName: quota.providerName,
        monthlyLimit: quota.monthlyLimit,
        monthlyUsed: quota.monthlyUsed,
        periodStart,
      },
    });
  }

  const existingLogs = await prisma.lookupLog.count();
  if (existingLogs === 0) {
    const sampleLogs = [
      // Current 24h window
      { trackingNumber: "EF123456789TH", carrierCode: "THAILAND_POST", fromCache: true, autoDetected: true, responseTimeMs: 18, providerName: "CACHE", hoursAgo: 1 },
      { trackingNumber: "TH01234567890A", carrierCode: "FLASH", fromCache: false, autoDetected: true, responseTimeMs: 410, providerName: "AGGREGATOR", hoursAgo: 2 },
      { trackingNumber: "SPXTH0492817364", carrierCode: "SPX", fromCache: true, autoDetected: true, responseTimeMs: 15, providerName: "CACHE", hoursAgo: 3 },
      { trackingNumber: "829104551234", carrierCode: "JNT", fromCache: false, autoDetected: true, responseTimeMs: 520, providerName: "AGGREGATOR", hoursAgo: 4 },
      { trackingNumber: "KEX1234567890", carrierCode: "KEX", fromCache: true, autoDetected: true, responseTimeMs: 22, providerName: "CACHE", hoursAgo: 5 },
      { trackingNumber: "UNKNOWN998877", carrierCode: "UNKNOWN", fromCache: false, autoDetected: false, responseTimeMs: 680, statusCode: 404, isError: true, providerName: "AGGREGATOR", hoursAgo: 6 },
      { trackingNumber: "EF123456789TH", carrierCode: "THAILAND_POST", fromCache: true, autoDetected: true, responseTimeMs: 12, providerName: "CACHE", hoursAgo: 7 },
      { trackingNumber: "TH01234567890A", carrierCode: "FLASH", fromCache: true, autoDetected: true, responseTimeMs: 19, providerName: "CACHE", hoursAgo: 8 },
      // Previous 24h window (for KPI delta comparison)
      { trackingNumber: "EF123456789TH", carrierCode: "THAILAND_POST", fromCache: false, autoDetected: true, responseTimeMs: 390, providerName: "THAILAND_POST", hoursAgo: 28 },
      { trackingNumber: "TH01234567890A", carrierCode: "FLASH", fromCache: true, autoDetected: true, responseTimeMs: 21, providerName: "CACHE", hoursAgo: 30 },
      { trackingNumber: "SPXTH0492817364", carrierCode: "SPX", fromCache: false, autoDetected: true, responseTimeMs: 470, providerName: "AGGREGATOR", hoursAgo: 32 },
      { trackingNumber: "829104551234", carrierCode: "JNT", fromCache: false, autoDetected: false, responseTimeMs: 610, statusCode: 404, isError: true, providerName: "AGGREGATOR", hoursAgo: 35 },
      { trackingNumber: "KEX1234567890", carrierCode: "KEX", fromCache: true, autoDetected: true, responseTimeMs: 17, providerName: "CACHE", hoursAgo: 38 },
      { trackingNumber: "EF123456789TH", carrierCode: "THAILAND_POST", fromCache: true, autoDetected: true, responseTimeMs: 14, providerName: "CACHE", hoursAgo: 40 },
    ];

    await prisma.lookupLog.createMany({
      data: sampleLogs.map((log) => ({
        trackingNumber: log.trackingNumber,
        carrierCode: log.carrierCode,
        fromCache: log.fromCache,
        autoDetected: log.autoDetected,
        responseTimeMs: log.responseTimeMs,
        statusCode: log.statusCode ?? 200,
        isError: log.isError ?? false,
        providerName: log.providerName,
        createdAt: hoursAgo(log.hoursAgo),
      })),
    });
  }

  console.log("Seeding admin users...");
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? "tan.tanapat2002@gmail.com").toLowerCase();
  const seedUsers = [
    { email: adminEmail, name: "Tan (Owner)", role: "ADMIN" as const, isActive: true },
    { email: "support@mee9.local", name: "Support Team", role: "SUPPORT" as const, isActive: true },
    { email: "viewer@mee9.local", name: "Viewer Account", role: "VIEWER" as const, isActive: true },
  ];

  for (const user of seedUsers) {
    await prisma.adminUser.upsert({
      where: { email: user.email },
      update: {},
      create: {
        email: user.email,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
