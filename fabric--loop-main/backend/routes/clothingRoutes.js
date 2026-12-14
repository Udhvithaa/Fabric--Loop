const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Clothing = require("../models/Clothing");
const SwapRequest = require("../models/SwapRequest");
const DonationRequest = require("../models/DonationRequest");
const RentalRequest = require("../models/RentalRequest");
const ResellRequest = require("../models/ResellRequest");

const authMiddleware = require("../middleware/authMiddleware");

// Add a clothing item
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      size,
      condition,
      imageUrl,
      listingType,
      price,
      securityDeposit,
      rentalDuration
    } = req.body;

    // Validate rental pricing
    if (
      listingType === "Rent" &&
      (
        !Number.isFinite(Number(price)) ||
        Number(price) < 1 ||
        !Number.isFinite(Number(securityDeposit)) ||
        Number(securityDeposit) < 1
      )
    ) {
      return res.status(400).json({
        message: "Enter a valid rental price and security deposit."
      });
    }

    // Validate reselling price
    if (
      listingType === "Resell" &&
      (
        !["number", "string"].includes(typeof price) ||
        !Number.isFinite(Number(price)) ||
        Number(price) < 1
      )
    ) {
      return res.status(400).json({
        message: "Enter a valid selling price of at least ₹1."
      });
    }

    const clothing = new Clothing({
      title,
      description,
      category,
      size,
      condition,
      imageUrl,
      listingType,

      price:
        listingType === "Rent" || listingType === "Resell"
          ? Number(price)
          : 0,

      securityDeposit:
        listingType === "Rent"
          ? Number(securityDeposit)
          : 0,

      rentalDuration: rentalDuration || "",

      owner: req.user.id,

      status: "Available"
    });

    const savedClothing = await clothing.save();

    res.status(201).json({
      message: "Clothing item added successfully!",
      clothing: savedClothing
    });

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

// Get all clothing except withdrawn listings
router.get("/", async (req, res) => {
  try {
    const clothes = await Clothing.find({
      status: { $ne: "Withdrawn" }
    }).sort({
      createdAt: -1
    });

    res.status(200).json(clothes);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// Helper for transaction errors
const fail = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  throw error;
};

// Delete listing using soft deletion
router.delete("/:id", authMiddleware, async (req, res) => {

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      message: "Invalid clothing ID."
    });
  }

  let session;

  try {
    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      const clothing = await Clothing.findById(
        req.params.id
      ).session(session);

      if (!clothing) {
        fail(404, "Clothing item not found.");
      }

      // Only the owner can delete their listing
      if (
        String(clothing.owner) !== String(req.user.id)
      ) {
        fail(403, "You can only delete your own listings.");
      }

      if (clothing.status === "Withdrawn") {
        fail(409, "This listing has already been deleted.");
      }

      // Protect ongoing and completed transactions
      if (clothing.status !== "Available") {
        fail(
          409,
          "Only available listings can be deleted."
        );
      }

      // Atomically withdraw the clothing
      const withdrawn = await Clothing.findOneAndUpdate(
        {
          _id: clothing._id,
          owner: req.user.id,
          status: "Available"
        },
        {
          $set: { status: "Withdrawn" }
        },
        {
          new: true,
          session,
          runValidators: true
        }
      );

      if (!withdrawn) {
        fail(409, "This listing is no longer available.");
      }

      // Check active swap requests
      const activeSwap = await SwapRequest.exists({
        status: "Accepted",
        $or: [
          { requestedClothing: clothing._id },
          { offeredClothing: clothing._id }
        ]
      }).session(session);

      // Check active donation requests
      const activeDonation = await DonationRequest.exists({
        clothing: clothing._id,
        status: "Accepted"
      }).session(session);

      // Check active rentals
      const activeRental = await RentalRequest.exists({
        clothing: clothing._id,
        status: { $in: ["Accepted", "Rented"] }
      }).session(session);

      // Check active purchase requests
      const activeResell = await ResellRequest.exists({
        clothing: clothing._id,
        status: "Accepted"
      }).session(session);

      if (
        activeSwap ||
        activeDonation ||
        activeRental ||
        activeResell
      ) {
        fail(
          409,
          "This clothing has an ongoing transaction and cannot be deleted."
        );
      }

      // Cancel pending swap requests involving either item
      await SwapRequest.updateMany(
        {
          status: "Pending",
          $or: [
            { requestedClothing: clothing._id },
            { offeredClothing: clothing._id }
          ]
        },
        {
          $set: { status: "Cancelled" }
        },
        { session }
      );

      // Cancel pending donation requests
      await DonationRequest.updateMany(
        {
          clothing: clothing._id,
          status: "Pending"
        },
        {
          $set: { status: "Cancelled" }
        },
        { session }
      );

      // Cancel pending rental requests
      await RentalRequest.updateMany(
        {
          clothing: clothing._id,
          status: "Pending"
        },
        {
          $set: { status: "Cancelled" }
        },
        { session }
      );

      // Cancel pending purchase requests
      await ResellRequest.updateMany(
        {
          clothing: clothing._id,
          status: "Pending"
        },
        {
          $set: { status: "Cancelled" }
        },
        { session }
      );

    });

    res.status(200).json({
      message: "Listing deleted successfully. Any pending requests have been cancelled."
    });

  } catch (error) {
    res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Unable to delete listing. Please try again."
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

module.exports = router;