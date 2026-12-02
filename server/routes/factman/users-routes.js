import express from "express";
import { z } from "zod";
import { validateObjectId, validate, paginationQuerySchema } from "../../middleware/validate.js";
import {
  getAllUsers,
  blockUser,
  unblockUser,
  createUser,
  updateUser,
  deleteUser,
} from "../../controllers/factman/users-controller.js";

const router = express.Router();

router.get("/", validate({ query: paginationQuerySchema().extend({ role: z.string().max(30).optional(), search: z.string().max(100).optional() }) }), getAllUsers);
router.post("/", createUser); 
router.put("/:id", validateObjectId("id"), updateUser);
router.delete("/:id", validateObjectId("id"), deleteUser);
router.put("/block/:id", validateObjectId("id"), blockUser);
router.put("/unblock/:id", validateObjectId("id"), unblockUser);

export default router;
