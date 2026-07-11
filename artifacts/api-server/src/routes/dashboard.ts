import { Router, type IRouter } from "express";
import { db, bookingsTable, vehiclesTable, usersTable } from "@workspace/db";
import { eq, count, sum, sql, inArray } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";

const router: IRouter = Router();

async function getVehiclesByIds(ids: number[]) {
  if (ids.length === 0) return [];
  if (ids.length === 1) return db.select().from(vehiclesTable).where(eq(vehiclesTable.id, ids[0]));
  return db.select().from(vehiclesTable).where(inArray(vehiclesTable.id, ids));
}

async function getUsersByIds(ids: number[]) {
  if (ids.length === 0) return [];
  if (ids.length === 1) return db.select().from(usersTable).where(eq(usersTable.id, ids[0]));
  return db.select().from(usersTable).where(inArray(usersTable.id, ids));
}

router.get("/dashboard/stats", requireAdmin, async (req, res): Promise<void> => {
  const [vehicleStats] = await db
    .select({
      total: count(),
      available: sql<number>`SUM(CASE WHEN ${vehiclesTable.available} = true THEN 1 ELSE 0 END)`,
    })
    .from(vehiclesTable);

  const [bookingStats] = await db
    .select({
      total: count(),
      active: sql<number>`SUM(CASE WHEN ${bookingsTable.status} = 'confirmed' THEN 1 ELSE 0 END)`,
      revenue: sum(bookingsTable.totalCost),
    })
    .from(bookingsTable);

  const typeRows = await db
    .select({
      type: vehiclesTable.type,
      count: count(),
    })
    .from(vehiclesTable)
    .groupBy(vehiclesTable.type);

  res.json({
    totalVehicles: Number(vehicleStats.total),
    availableVehicles: Number(vehicleStats.available ?? 0),
    totalBookings: Number(bookingStats.total),
    activeBookings: Number(bookingStats.active ?? 0),
    totalRevenue: parseFloat(String(bookingStats.revenue ?? 0)),
    vehiclesByType: typeRows.map((r) => ({ type: r.type, count: Number(r.count) })),
  });
});

router.get("/dashboard/my-stats", requireAuth, async (req, res): Promise<void> => {
  const currentUser = (req as any).user;

  const allBookings = await db
    .select()
    .from(bookingsTable)
    .where(eq(bookingsTable.userId, currentUser.id));

  const totalBookings = allBookings.length;
  const activeBookings = allBookings.filter((b) => b.status === "confirmed").length;
  const completedBookings = allBookings.filter((b) => b.status === "completed").length;
  const totalSpent = allBookings
    .filter((b) => b.status !== "cancelled")
    .reduce((s, b) => s + parseFloat(b.totalCost), 0);

  res.json({ totalBookings, activeBookings, totalSpent, completedBookings });
});

router.get("/dashboard/recent-activity", requireAdmin, async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(bookingsTable)
    .orderBy(sql`${bookingsTable.createdAt} DESC`)
    .limit(10);

  const vehicleIds = [...new Set(rows.map((r) => r.vehicleId))];
  const vehicles = await getVehiclesByIds(vehicleIds);
  const vehicleMap = Object.fromEntries(vehicles.map((v) => [v.id, v]));

  const userIds = [...new Set(rows.map((r) => r.userId))];
  const users = await getUsersByIds(userIds);
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  res.json(
    rows.map((b) => ({
      ...b,
      totalCost: parseFloat(b.totalCost),
      vehicle: vehicleMap[b.vehicleId]
        ? { ...vehicleMap[b.vehicleId], pricePerDay: parseFloat(vehicleMap[b.vehicleId].pricePerDay) }
        : undefined,
      user: userMap[b.userId]
        ? {
            id: userMap[b.userId].id,
            email: userMap[b.userId].email,
            name: userMap[b.userId].name,
            role: userMap[b.userId].role,
            createdAt: userMap[b.userId].createdAt,
          }
        : undefined,
    }))
  );
});

export default router;
