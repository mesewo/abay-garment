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
    } else if (part === "query") {
      Object.defineProperty(req, "query", {
        configurable: true,
        enumerable: true,
        writable: true,
        value: result.data,
      });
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
  const page = Math.min(10_000, Math.max(1, Number(query.page) || 1));
  const limit = Math.min(maxLimit, Math.max(1, Number(query.limit) || 20));
  return { page, limit, skip: (page - 1) * limit };
};

const paginationNumber = (max) =>
  z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(max)).optional();

export const paginationQuerySchema = (maxLimit = 100) =>
  z.object({
    page: paginationNumber(10_000),
    limit: paginationNumber(maxLimit),
  }).passthrough();
