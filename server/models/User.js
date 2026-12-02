import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    userName: {
      type: String,
      required: function () {
        return !this.googleId; // Only required for non-Google users
      },
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: function (v) {
          return /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(v);
        },
        message: "Please enter a valid email",
      },
    },
    password: {
      type: String,
      required: function () {
        return !this.googleId; // Only required for non-Google users
      },
      minlength: [6, "Password must be at least 6 characters"],
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    role: {
      type: String,
      enum: [
        "admin",
        "buyer",
        "seller",
        "store_keeper",
        "assistance",
        "accountant",
        "factman",
      ],
      default: "buyer",
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    tokenVersion: { type: Number, default: 0 },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: Date,
    emailSendLastAt: Date,
    emailSendWindowStartedAt: Date,
    emailSendCount: { type: Number, default: 0 },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    profile: {
      firstName: String,
      lastName: String,
      phone: {
        type: String,
        validate: {
          validator: function (v) {
            return /^[0-9]{10,15}$/.test(v);
          },
          message: "Please enter a valid phone number",
        },
      },
      address: {
        street: String,
        city: String,
        state: String,
        country: String,
        zipCode: String,
      },
      avatar: String, // <-- Add this line for profile image URL
    },
    sellerProfile: {
      storeName: String,
      taxId: { type: String, select: false },
      bankAccount: { type: String, select: false },
    },
    lastLogin: {
      type: Date,
      default: Date.now,
    },
    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        delete ret.tokenVersion;
        delete ret.failedLoginAttempts;
        delete ret.lockUntil;
        delete ret.emailSendLastAt;
        delete ret.emailSendWindowStartedAt;
        delete ret.emailSendCount;
        return ret;
      },
    },
  }
);
export default mongoose.model("User", UserSchema);
