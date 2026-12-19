import { Router } from "express";
import { ServiceArea } from "../models/ServiceArea.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const data = await ServiceArea.find({ isActive: true }).sort({ city: 1, name: 1 }).lean();
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

export default router;
