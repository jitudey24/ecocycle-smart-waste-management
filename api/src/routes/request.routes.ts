import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { CollectionRequest } from "../models/CollectionRequest.js";
import { WasteCategory } from "../models/WasteCategory.js";
import { ServiceArea } from "../models/ServiceArea.js";
import { authenticate, allowRoles } from "../middleware/authenticate.js";

const router = Router();
const createSchema = z.object({
  items: z.array(z.object({ categoryId: z.string().min(1), estimatedWeightKg: z.number().positive() })).min(1),
  pickupAddress: z.string().min(8),
  serviceArea: z.string().min(2),
  preferredPickupAt: z.coerce.date(),
  description: z.string().max(1000).optional(),
  imageUrls: z.array(z.string().url()).max(5).optional()
});

router.use(authenticate, allowRoles("CUSTOMER"));

router.post("/", async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: "Invalid request data", errors: parsed.error.flatten() });
      return;
    }
    if (parsed.data.preferredPickupAt <= new Date()) {
      res.status(400).json({ success: false, message: "Pickup date must be in the future" });
      return;
    }
    const area = await ServiceArea.findOne({ name: parsed.data.serviceArea, isActive: true }).lean();
    if (!area) {
      res.status(400).json({ success: false, message: "Selected service area is unavailable" });
      return;
    }
    const ids = [...new Set(parsed.data.items.map((item) => item.categoryId))];
    const categories = await WasteCategory.find({ _id: { $in: ids }, isActive: true }).lean();
    if (categories.length !== ids.length) {
      res.status(400).json({ success: false, message: "One or more categories are unavailable" });
      return;
    }
    const categoryMap = new Map(categories.map((category) => [String(category._id), category]));
    const items = parsed.data.items.map((item) => {
      const category = categoryMap.get(item.categoryId)!;
      return {
        categoryId: category._id,
        categoryName: category.name,
        pricePerKg: category.pricePerKg,
        estimatedWeightKg: item.estimatedWeightKg
      };
    });
    const estimatedFee = items.reduce((sum, item) => sum + item.pricePerKg * item.estimatedWeightKg, 0);
    const data = await CollectionRequest.create({
      ...parsed.data,
      items,
      estimatedFee: Number(estimatedFee.toFixed(2)),
      customerId: req.user!.id,
      requestNumber: `EC-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`
    });
    res.status(201).json({ success: true, data });
  } catch (error) { next(error); }
});

router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const filter: Record<string, unknown> = { customerId: req.user!.id };
    if (typeof req.query.status === "string") filter.status = req.query.status;
    const [data, total] = await Promise.all([
      CollectionRequest.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      CollectionRequest.countDocuments(filter)
    ]);
    res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const data = await CollectionRequest.findOne({ _id: req.params.id, customerId: req.user!.id }).lean();
    if (!data) { res.status(404).json({ success: false, message: "Request not found" }); return; }
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.patch("/:id/cancel", async (req, res, next) => {
  try {
    const data = await CollectionRequest.findOne({ _id: req.params.id, customerId: req.user!.id });
    if (!data) { res.status(404).json({ success: false, message: "Request not found" }); return; }
    if (!["REQUESTED", "APPROVED", "SCHEDULED"].includes(data.status)) {
      res.status(409).json({ success: false, message: "This request can no longer be cancelled" });
      return;
    }
    data.status = "CANCELLED";
    await data.save();
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

export default router;
