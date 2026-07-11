import { Router, type IRouter } from "express";
import { db, vehiclesTable } from "@workspace/db";
import { eq, and, gte, lte, ilike, sql } from "drizzle-orm";
import { requireAdmin, requireAuth } from "../lib/auth";
import {
  ListVehiclesQueryParams,
  GetVehicleParams,
  UpdateVehicleParams,
  DeleteVehicleParams,
  CreateVehicleBody,
  UpdateVehicleBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeVehicle(v: any) {
  return {
    ...v,
    pricePerDay: parseFloat(v.pricePerDay),
  };
}

router.get("/vehicles/types", async (req, res): Promise<void> => {
  const rows = await db.selectDistinct({ type: vehiclesTable.type }).from(vehiclesTable);
  res.json(rows.map((r) => r.type));
});

router.get("/vehicles", async (req, res): Promise<void> => {
  const parsed = ListVehiclesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { type, minPrice, maxPrice, available, search } = parsed.data;

  const conditions = [];
  if (type) conditions.push(eq(vehiclesTable.type, type));
  if (minPrice !== undefined) conditions.push(gte(vehiclesTable.pricePerDay, String(minPrice)));
  if (maxPrice !== undefined) conditions.push(lte(vehiclesTable.pricePerDay, String(maxPrice)));
  if (available !== undefined) conditions.push(eq(vehiclesTable.available, available));
  if (search) {
    conditions.push(
      sql`(${vehiclesTable.name} ILIKE ${'%' + search + '%'} OR ${vehiclesTable.description} ILIKE ${'%' + search + '%'} OR ${vehiclesTable.brand} ILIKE ${'%' + search + '%'})`
    );
  }

  const vehicles =
    conditions.length > 0
      ? await db.select().from(vehiclesTable).where(and(...conditions))
      : await db.select().from(vehiclesTable);

  res.json(vehicles.map(serializeVehicle));
});

router.post("/vehicles", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateVehicleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const [vehicle] = await db
    .insert(vehiclesTable)
    .values({
      ...data,
      pricePerDay: String(data.pricePerDay),
      available: data.available ?? true,
    })
    .returning();

  res.status(201).json(serializeVehicle(vehicle));
});

router.get("/vehicles/:id", async (req, res): Promise<void> => {
  const params = GetVehicleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, params.data.id));
  if (!vehicle) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }

  res.json(serializeVehicle(vehicle));
});

router.patch("/vehicles/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateVehicleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateVehicleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const updateData: any = { ...data };
  if (data.pricePerDay !== undefined) {
    updateData.pricePerDay = String(data.pricePerDay);
  }

  const [vehicle] = await db
    .update(vehiclesTable)
    .set(updateData)
    .where(eq(vehiclesTable.id, params.data.id))
    .returning();

  if (!vehicle) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }

  res.json(serializeVehicle(vehicle));
});

router.delete("/vehicles/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteVehicleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [vehicle] = await db.delete(vehiclesTable).where(eq(vehiclesTable.id, params.data.id)).returning();
  if (!vehicle) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
