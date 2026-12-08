import express from "express";
import { z } from "zod";
import { validateObjectId, validate, paginationQuerySchema, passwordSchema } from "../../middleware/validate.js";
import {
  getAllUsers,
  blockUser,
  unblockUser,
  createUser,
  updateUser,
  deleteUser,
} from "../../controllers/admin/users-controller.js";

const router = express.Router();

router.get("/", validate({ query: paginationQuerySchema().extend({ role: z.string().max(30).optional(), search: z.string().max(100).optional() }) }), getAllUsers);
router.post("/", validate({ body: z.object({ userName: z.string().trim().min(3).max(50), email: z.string().email().max(254), password: passwordSchema, role: z.enum(["buyer", "seller", "store_keeper", "assistance", "accountant", "factman", "admin"]) }).passthrough() }), createUser);
router.put("/:id", validateObjectId("id"), updateUser);
router.delete("/:id", validateObjectId("id"), deleteUser);
router.put("/block/:id", validateObjectId("id"), blockUser);
router.put("/unblock/:id", validateObjectId("id"), unblockUser);

export default router;
