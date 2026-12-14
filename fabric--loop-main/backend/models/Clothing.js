const mongoose = require("mongoose");

const clothingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    category: {
      type: String,
      required: true
    },

    size: {
      type: String,
      required: true
    },

    condition: {
      type: String,
      enum: ["New", "Like New", "Good", "Fair"],
      required: true
    },

    imageUrl: {
      type: String,
      default: ""
    },

    listingType: {
      type: String,
      enum: ["Donate", "Swap", "Rent", "Resell"],
      required: true
    },

    price: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: function (value) {
          return (
            !["Rent", "Resell"].includes(this.listingType) ||
            (Number.isFinite(value) && value >= 1)
          );
        },
        message: "Rental or selling price must be at least ₹1."
      }
    },

    securityDeposit: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: function (value) {
          return this.listingType !== "Rent" || value > 0;
        },
        message: "Security deposit must be greater than zero."
      }
    },

    rentalDuration: {
      type: String,
      default: ""
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    status: {
      type: String,
      enum: ["Available", "Requested", "Completed", "Withdrawn"],
      default: "Available"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Clothing", clothingSchema);