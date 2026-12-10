import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  find: vi.fn(),
  findById: vi.fn(),
}));

vi.mock("../models/ContactMessage.js", () => ({
  default: {
    create: mocks.create,
    find: mocks.find,
    findById: mocks.findById,
  },
}));

import {
  createContactMessage,
  getContactMessages,
  updateContactMessageStatus,
} from "../controllers/shop/contact-controller.js";

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("contact message controller", () => {
  it("persists only contact form fields and reports success", async () => {
    mocks.create.mockResolvedValue({ _id: "message-id" });
    const body = {
      name: "Customer",
      email: "customer@example.com",
      subject: "Question",
      message: "Please call me.",
      role: "admin",
    };
    const res = response();

    await createContactMessage({ body }, res);

    expect(mocks.create).toHaveBeenCalledWith({
      name: body.name,
      email: body.email,
      subject: body.subject,
      message: body.message,
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it("returns recent messages for the protected staff inbox", async () => {
    const messages = [{ _id: "message-id" }];
    const query = { sort: vi.fn(), limit: vi.fn(), lean: vi.fn().mockResolvedValue(messages) };
    query.sort.mockReturnValue(query);
    query.limit.mockReturnValue(query);
    mocks.find.mockReturnValue(query);
    const res = response();

    await getContactMessages({}, res);

    expect(query.sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(query.limit).toHaveBeenCalledWith(100);
    expect(res.body.messages).toEqual(messages);
  });

  it("records the authenticated staff member when resolving a message", async () => {
    const message = { save: vi.fn().mockResolvedValue(undefined) };
    mocks.findById.mockResolvedValue(message);
    const res = response();

    await updateContactMessageStatus(
      { params: { id: "message-id" }, body: { status: "resolved" }, user: { id: "staff-id" } },
      res
    );

    expect(message.status).toBe("resolved");
    expect(message.handledBy).toBe("staff-id");
    expect(message.handledAt).toBeInstanceOf(Date);
    expect(message.save).toHaveBeenCalled();
  });
});