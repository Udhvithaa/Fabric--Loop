const mongoose = require("mongoose");

const rentalRequestSchema = new mongoose.Schema(
  {
    clothing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clothing",
      required: true
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    renter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    startDate: {
      type: Date,
      required: true
    },

    endDate: {
      type: Date,
      required: true
    },

    rentalDays: {
      type: Number,
      required: true,
      min: 1
    },

    pricePerDay: {
      type: Number,
      required: true,
      min: 1
    },

    rentalAmount: {
      type: Number,
      required: true,
      min: 1
    },

    securityDeposit: {
      type: Number,
      required: true,
      min: 1
    },

    totalAmount: {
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
        "Rented",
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

    renterPaymentConfirmed: {
      type: Boolean,
      default: false
    },

    ownerPaymentConfirmed: {
      type: Boolean,
      default: false
    },

    ownerHandoverConfirmed: {
      type: Boolean,
      default: false
    },

    renterHandoverConfirmed: {
      type: Boolean,
      default: false
    },

    renterReturnConfirmed: {
      type: Boolean,
      default: false
    },

    ownerReturnConfirmed: {
      type: Boolean,
      default: false
    },

    ownerRefundConfirmed: {
      type: Boolean,
      default: false
    },

    renterRefundConfirmed: {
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

rentalRequestSchema.index(
  { clothing: 1, renter: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: {
        $in: ["Pending", "Accepted", "Rented"]
      }
    }
  }
);

rentalRequestSchema.index(
  { clothing: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: {
        $in: ["Accepted", "Rented"]
      }
    }
  }
);

rentalRequestSchema.index({ owner: 1, createdAt: -1 });
rentalRequestSchema.index({ renter: 1, createdAt: -1 });

module.exports = mongoose.model(
  "RentalRequest",
  rentalRequestSchema
);