import express from "express";
import { z } from "zod";
import { validate, objectIdSchema } from "../../middleware/validate.js";
import {
  addAddress,
  fetchAllAddress,
  editAddress,
  deleteAddress,
} from "../../controllers/shop/address-controller.js";

const router = express.Router();

router.post("/add", validate({ body: z.object({ address: z.string().min(1), city: z.string().min(1), pincode: z.string().min(1), phone: z.string().min(1) }).passthrough() }), addAddress);
router.get("/get/:userId", validate({ params: z.object({ userId: objectIdSchema }).passthrough() }), fetchAllAddress);
router.delete("/delete/:userId/:addressId", validate({ params: z.object({ userId: objectIdSchema, addressId: objectIdSchema }).passthrough() }), deleteAddress);
router.put("/update/:userId/:addressId", validate({ params: z.object({ userId: objectIdSchema, addressId: objectIdSchema }).passthrough(), body: z.object({ address: z.string().min(1).optional(), city: z.string().min(1).optional(), pincode: z.string().min(1).optional(), phone: z.string().min(1).optional(), notes: z.string().max(1000).optional() }).passthrough() }), editAddress);

export default router;
