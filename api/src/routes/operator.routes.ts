import { Router } from "express";
import { z } from "zod";
import { authenticate, allowRoles } from "../middleware/authenticate.js";
import { CollectionRequest } from "../models/CollectionRequest.js";

const router = Router();
router.use(authenticate, allowRoles("OPERATOR"));

router.get("/requests", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const filter: Record<string, unknown> = { operatorId: req.user!.id };
    if (typeof req.query.status === "string" && req.query.status) filter.status = req.query.status;
    const [data, total] = await Promise.all([
      CollectionRequest.find(filter).sort({ preferredPickupAt: 1 }).skip((page - 1) * limit).limit(limit).lean(),
      CollectionRequest.countDocuments(filter)
    ]);
    res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

router.get("/requests/:id", async (req, res, next) => {
  try {
    const data = await CollectionRequest.findOne({ _id: req.params.id, operatorId: req.user!.id }).lean();
    if (!data) { res.status(404).json({ success: false, message: "Assigned request not found" }); return; }
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.patch("/requests/:id/schedule", async (req, res, next) => {
  try {
    const body = z.object({ pickupAt: z.coerce.date(), notes: z.string().max(500).optional() }).safeParse(req.body);
    if (!body.success || body.data.pickupAt <= new Date()) { res.status(400).json({ success: false, message: "A future pickup date is required" }); return; }
    const request = await CollectionRequest.findOne({ _id: req.params.id, operatorId: req.user!.id });
    if (!request) { res.status(404).json({ success: false, message: "Assigned request not found" }); return; }
    if (request.status !== "SCHEDULED") { res.status(409).json({ success: false, message: "Only scheduled requests can be updated" }); return; }
    request.preferredPickupAt = body.data.pickupAt;
    if (body.data.notes) request.operatorNotes = body.data.notes;
    await request.save();
    res.json({ success: true, data: request });
  } catch (error) { next(error); }
});

router.patch("/requests/:id/collect", async (req, res, next) => {
  try {
    const body = z.object({
      items: z.array(z.object({
        categoryId: z.string().min(1),
        actualWeightKg: z.number().nonnegative(),
        recyclableWeightKg: z.number().nonnegative(),
        nonRecyclableWeightKg: z.number().nonnegative()
      })).min(1),
      notes: z.string().max(1000).optional()
    }).safeParse(req.body);
    if (!body.success) { res.status(400).json({ success: false, message: "Invalid collection details", errors: body.error.flatten() }); return; }
    const request = await CollectionRequest.findOne({ _id: req.params.id, operatorId: req.user!.id });
    if (!request) { res.status(404).json({ success: false, message: "Assigned request not found" }); return; }
    if (request.status !== "SCHEDULED") { res.status(409).json({ success: false, message: "Request is not ready for collection" }); return; }
    if (body.data.items.length !== request.items.length) { res.status(400).json({ success: false, message: "Every requested waste category must be processed" }); return; }
    let finalFee = 0;
    for (const submitted of body.data.items) {
      const item = request.items.find((entry) => String(entry.categoryId) === submitted.categoryId);
      if (!item) { res.status(400).json({ success: false, message: "Unknown waste category in collection data" }); return; }
      const split = submitted.recyclableWeightKg + submitted.nonRecyclableWeightKg;
      if (Math.abs(split - submitted.actualWeightKg) > 0.001) {
        res.status(400).json({ success: false, message: "Recyclable and non-recyclable weights must equal actual weight" }); return;
      }
      item.actualWeightKg = submitted.actualWeightKg;
      item.recyclableWeightKg = submitted.recyclableWeightKg;
      item.nonRecyclableWeightKg = submitted.nonRecyclableWeightKg;
      finalFee += submitted.actualWeightKg * item.pricePerKg;
    }
    request.finalFee = Number(finalFee.toFixed(2));
    request.status = "AWAITING_PAYMENT";
    request.paymentStatus = "UNPAID";
    request.collectedAt = new Date();
    if (body.data.notes) request.operatorNotes = body.data.notes;
    await request.save();
    res.json({ success: true, data: request });
  } catch (error) { next(error); }
});

export default router;
