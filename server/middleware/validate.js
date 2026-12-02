import { z } from "zod";

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Must be a valid ObjectId");
export const passwordSchema = z.string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be at most 72 characters.")
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must be at most 72 UTF-8 bytes.");

export const validate = ({ body, params, query } = {}) => (req, res, next) => {
  const errors = [];
  for (const [part, schema] of Object.entries({ body, params, query })) {
    if (!schema) continue;
    const result = schema.safeParse(req[part] || {});
    if (!result.success) {
      errors.push(...result.error.issues.map((issue) => ({
        path: [part, ...issue.path].join("."),
        message: issue.message,
      })));
    } else if (part === "body") {
      req.body = result.data;
    }
  }

  if (errors.length) {
    return res.status(400).json({
      success: false,
      message: "Invalid request data.",
      errors,
    });
  }
  return next();
};

export const validateObjectId = (paramName) =>
  validate({
    params: z.object({ [paramName]: objectIdSchema }).passthrough(),
  });

export const getPagination = (query = {}, maxLimit = 100) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
};

export const paginationQuerySchema = (maxLimit = 100) =>
  z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(maxLimit).optional(),
  }).passthrough();
