
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },

    organisation: {
      name: {
        type: String,
        trim: true,
        default: ""
      },

      description: {
        type: String,
        default: ""
      },

      contactEmail: {
        type: String,
        lowercase: true,
        trim: true,
        default: ""
      },

      website: {
        type: String,
        default: ""
      },

      address: {
        type: String,
        default: ""
      }
    },

    verificationStatus: {
      type: String,
      enum: [
        "Not Applied",
        "Pending",
        "Verified",
        "Rejected"
      ],
      default: "Not Applied"
    },

    verificationNote: {
      type: String,
      default: ""
    },

    verificationReviewedAt: {
      type: Date,
      default: null
    }
  },

  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
