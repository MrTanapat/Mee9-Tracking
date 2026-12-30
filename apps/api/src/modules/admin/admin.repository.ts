import type { Prisma } from "@prisma/client";
import type {
  AdminParcelListQuery,
  CreateAdminUserRequest,
  UpdateAdminUserRequest,
} from "@mee9/shared";
import { prisma } from "../../common/prisma";

export class AdminRepository {
  async getLookupLogsBetween(start: Date, end: Date) {
    return prisma.lookupLog.findMany({
      where: {
        createdAt: {
          gte: start,
          lt: end,
        },
      },
      select: {
        fromCache: true,
        autoDetected: true,
        carrierCode: true,
        isError: true,
      },
    });
  }

  async getProviderQuotas() {
    return prisma.providerQuota.findMany({
      orderBy: { providerName: "asc" },
    });
  }

  async getMonthlyLiveUsageByProvider(monthStart: Date) {
    return prisma.lookupLog.groupBy({
      by: ["providerName"],
      where: {
        createdAt: { gte: monthStart },
        fromCache: false,
        providerName: { in: ["THAILAND_POST", "TRACK123"] },
      },
      _count: { _all: true },
    });
  }

  async getCarrierBreakdown() {
    return prisma.parcel.groupBy({
      by: ["carrierCode"],
      _count: { _all: true },
      orderBy: { carrierCode: "asc" },
    });
  }

  async findParcelsPaginated(query: AdminParcelListQuery) {
    const where: Prisma.ParcelWhereInput = {};

    if (query.search) {
      where.trackingNumber = {
        contains: query.search.toUpperCase(),
        mode: "insensitive",
      };
    }

    if (query.carrier) {
      where.carrierCode = query.carrier;
    }

    if (query.status) {
      where.currentStatus = query.status;
    }

    const orderBy: Prisma.ParcelOrderByWithRelationInput = {
      [query.sort]: query.order,
    };

    const skip = (query.page - 1) * query.pageSize;

    const [items, totalItems] = await prisma.$transaction([
      prisma.parcel.findMany({
        where,
        orderBy,
        skip,
        take: query.pageSize,
        include: {
          _count: {
            select: { events: true },
          },
        },
      }),
      prisma.parcel.count({ where }),
    ]);

    return { items, totalItems };
  }

  async deleteParcelById(id: string) {
    return prisma.parcel.delete({
      where: { id },
    });
  }

  // ---- Admin Users & Profile ----

  async listAdminUsers() {
    return prisma.adminUser.findMany({
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    });
  }

  async findAdminUserById(id: string) {
    return prisma.adminUser.findUnique({ where: { id } });
  }

  async findAdminUserByEmail(email: string) {
    return prisma.adminUser.findUnique({
      where: { email: email.toLowerCase() },
    });
  }

  async countActiveAdmins() {
    return prisma.adminUser.count({
      where: { role: "ADMIN", isActive: true },
    });
  }

  async createAdminUser(input: CreateAdminUserRequest) {
    return prisma.adminUser.create({
      data: {
        email: input.email.toLowerCase(),
        name: input.name,
        role: input.role,
        isActive: true,
      },
    });
  }

  async updateAdminUser(
    id: string,
    data: UpdateAdminUserRequest & { avatarUrl?: string | null },
  ) {
    return prisma.adminUser.update({
      where: { id },
      data,
    });
  }

  async deleteAdminUser(id: string) {
    return prisma.adminUser.delete({ where: { id } });
  }
}
