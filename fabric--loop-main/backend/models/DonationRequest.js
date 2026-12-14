const mongoose = require("mongoose");

const donationRequestSchema = new mongoose.Schema(
  {
    clothing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clothing",
      required: true,
    },

    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    requesterType: {
      type: String,
      enum: ["Individual", "NGO"],
      default: "Individual",
      required: true,
    },

    organisationName: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
      required: function () {
        return this.requesterType === "NGO";
      },
    },

    darpanId: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
      required: function () {
        return this.requesterType === "NGO";
      },
    },

    organisationWebsite: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
      required: function () {
        return this.requesterType === "NGO";
      },
      validate: {
        validator: function (value) {
          if (!value) {
            return this.requesterType !== "NGO";
          }

          try {
            const url = new URL(value);
            return ["https:", "http:"].includes(url.protocol);
          } catch {
            return false;
          }
        },
        message: "Enter a valid organisation website URL.",
      },
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    noResaleAgreement: {
      type: Boolean,
      required: true,
      validate: {
        validator: (value) => value === true,
        message:
          "You must agree not to resell donated clothes.",
      },
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Accepted",
        "Rejected",
        "Cancelled",
        "Completed",
      ],
      default: "Pending",
    },

    handoverLocation: {
      type: String,
      default: "",
      maxlength: 300,
    },

    handoverDate: {
      type: Date,
      default: null,
    },

    donorConfirmed: {
      type: Boolean,
      default: false,
    },

    receiverConfirmed: {
      type: Boolean,
      default: false,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },

  {
    timestamps: true,
  }
);

// Prevent duplicate active requests
donationRequestSchema.index(
  {
    clothing: 1,
    requester: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: {
        $in: ["Pending", "Accepted"],
      },
    },
  }
);

// Prevent multiple accepted requests
// for the same clothing item
donationRequestSchema.index(
  {
    clothing: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: "Accepted",
    },
  }
);

// Improve incoming request queries
donationRequestSchema.index({
  donor: 1,
  createdAt: -1,
});

// Improve outgoing request queries
donationRequestSchema.index({
  requester: 1,
  createdAt: -1,
});

module.exports = mongoose.model(
  "DonationRequest",
  donationRequestSchema
);