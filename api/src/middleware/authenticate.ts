import type { NextFunction, Request, Response } from "express";
import { getAuth } from "../lib/auth.js";

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const session = await getAuth().api.getSession({ headers: req.headers as HeadersInit });
    if (!session?.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    const user = session.user as typeof session.user & { role?: string; isActive?: boolean };
    if (user.isActive === false) {
      res.status(403).json({ success: false, message: "Account is inactive" });
      return;
    }
    const role = (user.role ?? "CUSTOMER").toUpperCase();
    if (!["ADMIN", "OPERATOR", "CUSTOMER"].includes(role)) {
      res.status(403).json({ success: false, message: "Invalid account role" });
      return;
    }
    req.user = { id: user.id, name: user.name, email: user.email, role: role as "ADMIN" | "OPERATOR" | "CUSTOMER" };
    next();
  } catch (error) { next(error); }
}

export function allowRoles(...roles: Array<"ADMIN" | "OPERATOR" | "CUSTOMER">) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) { res.status(401).json({ success: false, message: "Authentication required" }); return; }
    if (!roles.includes(req.user.role)) { res.status(403).json({ success: false, message: "You do not have permission" }); return; }
    next();
  };
}