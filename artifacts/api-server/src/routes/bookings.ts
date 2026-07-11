import { Router, type IRouter } from "express";
import { db, bookingsTable, vehiclesTable, usersTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  GetBookingParams,
  CreateBookingBody,
  UpdateBookingStatusParams,
  UpdateBookingStatusBody,
  CancelBookingParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeBooking(b: any, vehicle?: any, user?: any) {
  return {
    ...b,
    totalCost: parseFloat(b.totalCost),
    vehicle: vehicle
      ? { ...vehicle, pricePerDay: parseFloat(vehicle.pricePerDay) }
      : undefined,
    user: user
      ? { id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt }
      : undefined,
  };
}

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

router.get("/bookings", requireAuth, async (req, res): Promise<void> => {
  const currentUser = (req as any).user;
  let rows: any[];

  if (currentUser.role === "admin") {
    rows = await db.select().from(bookingsTable).orderBy(bookingsTable.createdAt);
  } else {
    rows = await db
      .select()
      .from(bookingsTable)
      .where(eq(bookingsTable.userId, currentUser.id))
      .orderBy(bookingsTable.createdAt);
  }

  const vehicleIds = [...new Set(rows.map((r) => r.vehicleId))];
  const vehicles = await getVehiclesByIds(vehicleIds);
  const vehicleMap = Object.fromEntries(vehicles.map((v) => [v.id, v]));

  const userIds = [...new Set(rows.map((r) => r.userId))];
  const users = await getUsersByIds(userIds);
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  res.json(rows.map((b) => serializeBooking(b, vehicleMap[b.vehicleId], userMap[b.userId])));
});

router.post("/bookings", requireAuth, async (req, res): Promise<void> => {
  const currentUser = (req as any).user;
  const parsed = CreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { vehicleId, startDate, endDate } = parsed.data;

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, vehicleId));
  if (!vehicle) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }
  if (!vehicle.available) {
    res.status(400).json({ error: "Vehicle is not available" });
    return;
  }

  const conflicting = await db
    .select()
    .from(bookingsTable)
    .where(and(eq(bookingsTable.vehicleId, vehicleId), eq(bookingsTable.status, "confirmed")));

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (start >= end) {
    res.status(400).json({ error: "End date must be after start date" });
    return;
  }

  for (const existing of conflicting) {
    const exStart = new Date(existing.startDate);
    const exEnd = new Date(existing.endDate);
    if (start < exEnd && end > exStart) {
      res.status(400).json({ error: "Vehicle is already booked for these dates" });
      return;
    }
  }

  const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const totalCost = days * parseFloat(vehicle.pricePerDay);

  const [booking] = await db
    .insert(bookingsTable)
    .values({
      userId: currentUser.id,
      vehicleId,
      startDate,
      endDate,
      totalCost: String(totalCost),
      status: "confirmed",
    })
    .returning();

  res.status(201).json(serializeBooking(booking, vehicle));
});

router.get("/bookings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetBookingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const currentUser = (req as any).user;
  const [booking] = await db
    .select()
    .from(bookingsTable)
    .where(eq(bookingsTable.id, params.data.id));

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  if (currentUser.role !== "admin" && booking.userId !== currentUser.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, booking.vehicleId));
  res.json(serializeBooking(booking, vehicle));
});

router.patch("/bookings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateBookingStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBookingStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const currentUser = (req as any).user;
  const [booking] = await db
    .select()
    .from(bookingsTable)
    .where(eq(bookingsTable.id, params.data.id));

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  if (currentUser.role !== "admin" && booking.userId !== currentUser.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [updated] = await db
    .update(bookingsTable)
    .set({ status: parsed.data.status })
    .where(eq(bookingsTable.id, params.data.id))
    .returning();

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, updated.vehicleId));
  res.json(serializeBooking(updated, vehicle));
});

router.post("/bookings/:id/cancel", requireAuth, async (req, res): Promise<void> => {
  const params = CancelBookingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const currentUser = (req as any).user;
  const [booking] = await db
    .select()
    .from(bookingsTable)
    .where(eq(bookingsTable.id, params.data.id));

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  if (currentUser.role !== "admin" && booking.userId !== currentUser.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [updated] = await db
    .update(bookingsTable)
    .set({ status: "cancelled" })
    .where(eq(bookingsTable.id, params.data.id))
    .returning();

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, updated.vehicleId));
  res.json(serializeBooking(updated, vehicle));
});

export default router;
