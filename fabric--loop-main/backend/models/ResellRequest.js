const mongoose = require("mongoose");

const resellRequestSchema = new mongoose.Schema(
  {
    clothing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clothing",
      required: true
    },

    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    sellingPrice: {
      type: Number,
      required: true,
      min: 1
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Accepted",
        "Rejected",
        "Cancelled",
        "Completed"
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

    buyerPaymentConfirmed: {
      type: Boolean,
      default: false
    },

    sellerPaymentConfirmed: {
      type: Boolean,
      default: false
    },

    sellerHandoverConfirmed: {
      type: Boolean,
      default: false
    },

    buyerHandoverConfirmed: {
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

// Prevent duplicate active requests from the same buyer
resellRequestSchema.index(
  { clothing: 1, buyer: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: {
        $in: ["Pending", "Accepted"]
      }
    }
  }
);

// Allow only one accepted buyer per clothing item
resellRequestSchema.index(
  { clothing: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "Accepted"
    }
  }
);

// Improve request lookup performance
resellRequestSchema.index({
  seller: 1,
  createdAt: -1
});

resellRequestSchema.index({
  buyer: 1,
  createdAt: -1
});

module.exports = mongoose.model(
  "ResellRequest",
  resellRequestSchema
);