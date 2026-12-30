import type { CarrierCode, ParcelStatus } from "@mee9/shared";
import type {
  CarrierProvider,
  ProviderTrackingEvent,
  ProviderTrackingResult,
} from "./provider.interface";

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

const MOCK_TIMELINES: Record<
  Exclude<CarrierCode, "UNKNOWN">,
  { status: ParcelStatus; events: ProviderTrackingEvent[] }
> = {
  THAILAND_POST: {
    status: "DELIVERED",
    events: [
      {
        status: "DELIVERED",
        description: "นำจ่ายสำเร็จ (ผู้รับได้รับสิ่งของแล้ว)",
        location: "ปณ.ลาดพร้าว",
        occurredAt: hoursAgo(2),
      },
      {
        status: "OUT_FOR_DELIVERY",
        description: "อยู่ระหว่างการนำจ่าย",
        location: "ปณ.ลาดพร้าว",
        occurredAt: hoursAgo(5),
      },
      {
        status: "IN_TRANSIT",
        description: "ออกจากศูนย์คัดแยก",
        location: "ศป.หลักสี่",
        occurredAt: hoursAgo(18),
      },
      {
        status: "INFO_RECEIVED",
        description: "รับฝากสิ่งของ",
        location: "ปณ.เชียงใหม่",
        occurredAt: hoursAgo(30),
      },
    ],
  },
  FLASH: {
    status: "IN_TRANSIT",
    events: [
      {
        status: "IN_TRANSIT",
        description: "พัสดุถึงศูนย์กระจายสินค้า",
        location: "วังน้อย ฮับ",
        occurredAt: hoursAgo(1),
      },
      {
        status: "INFO_RECEIVED",
        description: "เข้ารับพัสดุเรียบร้อย",
        location: "สาขาบางเขน",
        occurredAt: hoursAgo(9),
      },
    ],
  },
  SPX: {
    status: "OUT_FOR_DELIVERY",
    events: [
      {
        status: "OUT_FOR_DELIVERY",
        description: "พนักงานกำลังนำส่งพัสดุ",
        location: "คลังบางกะปิ",
        occurredAt: hoursAgo(0.5),
      },
      {
        status: "IN_TRANSIT",
        description: "พัสดุออกจากศูนย์คัดแยก",
        location: "SOC สมุทรปราการ",
        occurredAt: hoursAgo(6),
      },
    ],
  },
  JNT: {
    status: "EXCEPTION",
    events: [
      {
        status: "EXCEPTION",
        description: "ติดต่อผู้รับไม่ได้ จะนำส่งใหม่ในวันถัดไป",
        location: "สาขาห้วยขวาง",
        occurredAt: hoursAgo(2),
      },
      {
        status: "OUT_FOR_DELIVERY",
        description: "กำลังนำจ่ายพัสดุ",
        location: "สาขาห้วยขวาง",
        occurredAt: hoursAgo(5),
      },
    ],
  },
  KEX: {
    status: "INFO_RECEIVED",
    events: [
      {
        status: "INFO_RECEIVED",
        description: "สร้างใบนำส่งเรียบร้อย รอเข้ารับพัสดุ",
        location: "กรุงเทพมหานคร",
        occurredAt: hoursAgo(1),
      },
    ],
  },
};

export class MockCarrierProvider implements CarrierProvider {
  public readonly name = "MOCK";

  supports(carrier: CarrierCode): boolean {
    return carrier !== "UNKNOWN";
  }

  async fetchTracking(
    trackingNumber: string,
    carrier: CarrierCode,
  ): Promise<ProviderTrackingResult | null> {
    if (carrier === "UNKNOWN") return null;

    // Simulate realistic network latency
    await new Promise((resolve) => setTimeout(resolve, 120));

    const template = MOCK_TIMELINES[carrier];
    return {
      found: true,
      carrierCode: carrier,
      providerName: this.name,
      currentStatus: template.status,
      isDelivered: template.status === "DELIVERED",
      events: template.events,
      rawPayload: {
        mock: true,
        trackingNumber,
        carrier,
      },
    };
  }
}
