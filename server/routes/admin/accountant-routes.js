import express from "express";
import { z } from "zod";
import { validate, validateObjectId, paginationQuerySchema } from "../../middleware/validate.js";
import {
  getAllTransactions,
  getAllRequests,
  getAccountantStats,
  getAccountantRefunds,
  completeAccountantRefund,
} from "../../controllers/admin/accountant-controller.js";

const router = express.Router();

router.get("/transactions", getAllTransactions);
router.get("/requests", getAllRequests);
router.get("/stats", getAccountantStats);
router.get("/refunds", validate({ query: paginationQuerySchema().extend({ status: z.enum(["due", "refunded"]).optional() }) }), getAccountantRefunds);
router.post("/refunds/:id/complete", validateObjectId("id"), validate({ body: z.object({ providerReference: z.string().trim().min(1).max(200), note: z.string().max(1000).optional() }).passthrough() }), completeAccountantRefund);

export default router;
