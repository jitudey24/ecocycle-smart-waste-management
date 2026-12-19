import { model, Schema } from "mongoose";

const serviceAreaSchema = new Schema({
  name: { type: String, required: true, trim: true, unique: true },
  city: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true });

export const ServiceArea = model("ServiceArea", serviceAreaSchema);
