const mongoose = require("mongoose");

const swapRequestSchema = new mongoose.Schema(
  {
    requestedClothing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clothing",
      required: true
    },

    offeredClothing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clothing",
      required: true
    },

    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Accepted",
        "Rejected",
        "Completed",
        "Cancelled"
      ],
      default: "Pending"
    },

    handoverLocation: {
      type: String,
      default: "",
      maxlength: 300
    },

    handoverDate: {
      type: Date,
      default: null
    },

    ownerConfirmed: {
      type: Boolean,
      default: false
    },

    requesterConfirmed: {
      type: Boolean,
      default: false
    },

    completedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "SwapRequest",
  swapRequestSchema
);