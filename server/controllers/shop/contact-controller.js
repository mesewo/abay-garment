import logger from "../../utils/logger.js";
import ContactMessage from "../../models/ContactMessage.js";

export const createContactMessage = async (req, res) => {
  try {
    const contactMessage = await ContactMessage.create({
      name: req.body.name,
      email: req.body.email,
      subject: req.body.subject,
      message: req.body.message,
    });
    return res.status(201).json({
      success: true,
      message: "Your message has been sent to our team.",
      contactMessageId: contactMessage._id,
    });
  } catch (error) {
    logger.error("Create contact message error:", error);
    return res.status(500).json({ success: false, message: "Could not send your message." });
  }
};

export const getContactMessages = async (_req, res) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ success: true, messages });
  } catch (error) {
    logger.error("Get contact messages error:", error);
    return res.status(500).json({ success: false, message: "Could not load contact messages." });
  }
};

export const updateContactMessageStatus = async (req, res) => {
  try {
    const message = await ContactMessage.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ success: false, message: "Contact message not found." });
    }

    message.status = req.body.status;
    message.handledBy = req.user.id;
    message.handledAt = new Date();
    await message.save();
    return res.json({ success: true, message });
  } catch (error) {
    logger.error("Update contact message error:", error);
    return res.status(500).json({ success: false, message: "Could not update contact message." });
  }
};