import { afterEach, expect, it, vi } from "vitest";
import { getPagination, paginationQuerySchema, validate } from "../middleware/validate.js";

const runValidation = (query) => {
  const req = { query };
  const res = { status: vi.fn(() => res), json: vi.fn() };
  const next = vi.fn();
  validate({ query: paginationQuerySchema() })(req, res, next);
  return { req, res, next };
};

afterEach(() => vi.restoreAllMocks());

it("accepts decimal digit query strings and writes parsed pagination values back", () => {
  const { req, next } = runValidation({ page: "12", limit: "25", filter: "recent" });

  expect(next).toHaveBeenCalledOnce();
  expect(req.query).toEqual({ page: 12, limit: 25, filter: "recent" });
  expect(getPagination(req.query)).toEqual({ page: 12, limit: 25, skip: 275 });
});

it.each(["1.5", "1x", "-1", "10001"]) ("rejects invalid or over-cap page value %s", (page) => {
  const { res, next } = runValidation({ page });

  expect(next).not.toHaveBeenCalled();
  expect(res.status).toHaveBeenCalledWith(400);
});

it("rejects a non-digit limit instead of coercing it", () => {
  const { res, next } = runValidation({ limit: "2e1" });

  expect(next).not.toHaveBeenCalled();
  expect(res.status).toHaveBeenCalledWith(400);
});
