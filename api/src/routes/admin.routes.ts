import { Router } from "express";
import { z } from "zod";
import { authenticate, allowRoles } from "../middleware/authenticate.js";
import { CollectionRequest } from "../models/CollectionRequest.js";
import { ServiceArea } from "../models/ServiceArea.js";
import { WasteCategory } from "../models/WasteCategory.js";

const router = Router();
router.use(authenticate, allowRoles("ADMIN"));

const areaSchema = z.object({
  name: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional()
});

router.get("/overview", async (_req, res, next) => {
  try {
    const [totalRequests, pendingRequests, completedRequests, totalCategories, activeAreas] = await Promise.all([
      CollectionRequest.countDocuments(),
      CollectionRequest.countDocuments({ status: "REQUESTED" }),
      CollectionRequest.countDocuments({ status: "COMPLETED" }),
      WasteCategory.countDocuments({ isActive: true }),
      ServiceArea.countDocuments({ isActive: true })
    ]);
    const statusBreakdown = await CollectionRequest.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    res.json({ success: true, data: { totalRequests, pendingRequests, completedRequests, totalCategories, activeAreas, statusBreakdown } });
  } catch (error) { next(error); }
});

router.get("/requests", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const filter: Record<string, unknown> = {};
    if (typeof req.query.status === "string" && req.query.status) filter.status = req.query.status;
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      filter.requestNumber = { $regex: req.query.search.trim(), $options: "i" };
    }
    const [data, total] = await Promise.all([
      CollectionRequest.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      CollectionRequest.countDocuments(filter)
    ]);
    res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

router.patch("/requests/:id/decision", async (req, res, next) => {
  try {
    const body = z.object({ decision: z.enum(["APPROVED", "REJECTED"]), note: z.string().max(500).optional() }).safeParse(req.body);
    if (!body.success) { res.status(400).json({ success: false, message: "Invalid decision" }); return; }
    const request = await CollectionRequest.findById(req.params.id);
    if (!request) { res.status(404).json({ success: false, message: "Request not found" }); return; }
    if (request.status !== "REQUESTED") { res.status(409).json({ success: false, message: "Only requested items can be reviewed" }); return; }
    request.status = body.data.decision;
    if (body.data.note) request.operatorNotes = body.data.note;
    await request.save();
    res.json({ success: true, data: request });
  } catch (error) { next(error); }
});

router.patch("/requests/:id/assign", async (req, res, next) => {
  try {
    const body = z.object({ operatorId: z.string().min(1) }).safeParse(req.body);
    if (!body.success) { res.status(400).json({ success: false, message: "A valid operatorId is required" }); return; }
    const request = await CollectionRequest.findById(req.params.id);
    if (!request) { res.status(404).json({ success: false, message: "Request not found" }); return; }
    if (request.status !== "APPROVED") { res.status(409).json({ success: false, message: "Approve the request before assigning an operator" }); return; }
    request.operatorId = body.data.operatorId;
    request.status = "SCHEDULED";
    await request.save();
    res.json({ success: true, data: request });
  } catch (error) { next(error); }
});

router.get("/service-areas", async (_req, res, next) => {
  try {
    const data = await ServiceArea.find().sort({ city: 1, name: 1 }).lean();
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.post("/service-areas", async (req, res, next) => {
  try {
    const body = areaSchema.safeParse(req.body);
    if (!body.success) { res.status(400).json({ success: false, message: "Invalid service area", errors: body.error.flatten() }); return; }
    const data = await ServiceArea.create(body.data);
    res.status(201).json({ success: true, data });
  } catch (error) { next(error); }
});

router.patch("/service-areas/:id", async (req, res, next) => {
  try {
    const body = areaSchema.partial().extend({ isActive: z.boolean().optional() }).safeParse(req.body);
    if (!body.success || Object.keys(body.data ?? {}).length === 0) { res.status(400).json({ success: false, message: "Provide valid fields to update" }); return; }
    const data = await ServiceArea.findByIdAndUpdate(req.params.id, body.data, { new: true, runValidators: true });
    if (!data) { res.status(404).json({ success: false, message: "Service area not found" }); return; }
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.post("/categories", async (req, res, next) => {
  try {
    const body = z.object({ name: z.string().trim().min(2), description: z.string().max(500).optional(), pricePerKg: z.number().nonnegative(), isActive: z.boolean().optional() }).safeParse(req.body);
    if (!body.success) { res.status(400).json({ success: false, message: "Invalid category", errors: body.error.flatten() }); return; }
    const data = await WasteCategory.create(body.data);
    res.status(201).json({ success: true, data });
  } catch (error) { next(error); }
});

router.patch("/categories/:id", async (req, res, next) => {
  try {
    const body = z.object({ name: z.string().trim().min(2).optional(), description: z.string().max(500).optional(), pricePerKg: z.number().nonnegative().optional(), isActive: z.boolean().optional() }).safeParse(req.body);
    if (!body.success || Object.keys(body.data ?? {}).length === 0) { res.status(400).json({ success: false, message: "Provide valid category fields" }); return; }
    const data = await WasteCategory.findByIdAndUpdate(req.params.id, body.data, { new: true, runValidators: true });
    if (!data) { res.status(404).json({ success: false, message: "Category not found" }); return; }
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

export default router;
