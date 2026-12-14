const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const SwapRequest = require("../models/SwapRequest");
const Clothing = require("../models/Clothing");
const authMiddleware = require("../middleware/authMiddleware");

// Error helper
const fail = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  throw error;
};

// Transaction helper
const runTransaction = async (callback) => {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(
      () => callback(session)
    );

  } finally {
    await session.endSession();
  }
};

// Error handler
const handleError = (res, error) => {
  res.status(error.statusCode || 500).json({
    message: error.statusCode
      ? error.message
      : "Unable to process swap request. Please try again."
  });
};

// Lock available clothing for a transaction
const lockClothing = async (id, session) => {
  return Clothing.findOneAndUpdate(
    {
      _id: id,
      listingType: "Swap",
      status: "Available"
    },
    {
      $currentDate: { updatedAt: true }
    },
    {
      new: true,
      session
    }
  );
};

// Create a swap request
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      requestedClothing,
      offeredClothing
    } = req.body;

    if (
      !mongoose.isValidObjectId(requestedClothing) ||
      !mongoose.isValidObjectId(offeredClothing)
    ) {
      fail(400, "Please select both clothing items.");
    }

    if (
      String(requestedClothing).toLowerCase() ===
      String(offeredClothing).toLowerCase()
    ) {
      fail(400, "You cannot swap an item with itself.");
    }

    const savedRequest = await runTransaction(
      async (session) => {

        const requestedItem = await lockClothing(
          requestedClothing,
          session
        );

        const offeredItem = await lockClothing(
          offeredClothing,
          session
        );

        if (!requestedItem || !offeredItem) {
          fail(
            409,
            "Both items must be available Swap listings."
          );
        }

        // Prevent requesting your own clothing
        if (
          String(requestedItem.owner) ===
          String(req.user.id)
        ) {
          fail(400, "You cannot request your own clothing.");
        }

        // Offered clothing must belong to requester
        if (
          String(offeredItem.owner) !==
          String(req.user.id)
        ) {
          fail(
            403,
            "You can only offer your own clothing."
          );
        }

        // Prevent duplicate pending requests
        const existingRequest = await SwapRequest.findOne({
          requestedClothing,
          requester: req.user.id,
          status: "Pending"
        }).session(session);

        if (existingRequest) {
          fail(
            409,
            "You have already requested this clothing item."
          );
        }

        const swapRequest = new SwapRequest({
          requestedClothing,
          offeredClothing,
          requester: req.user.id,
          status: "Pending"
        });

        return await swapRequest.save({ session });
      }
    );

    res.status(201).json({
      message: "Swap request sent successfully!",
      swapRequest: savedRequest
    });

  } catch (error) {
    handleError(res, error);
  }
});

// Get incoming and outgoing swap requests
router.get("/", authMiddleware, async (req, res) => {
  try {
    const myClothing = await Clothing.find({
      owner: req.user.id
    }).select("_id");

    const myClothingIds = myClothing.map(
      (item) => item._id
    );

    const requests = await SwapRequest.find({
      $or: [
        { requester: req.user.id },
        {
          requestedClothing: {
            $in: myClothingIds
          }
        }
      ]
    })
      .populate("requester", "name email")
      .populate("requestedClothing")
      .populate("offeredClothing")
      .sort({ createdAt: -1 });

    res.status(200).json(requests);

  } catch (error) {
    handleError(res, error);
  }
});

// Accept or reject a swap request
router.patch("/:id", authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      fail(400, "Invalid swap request ID.");
    }

    if (!["Accepted", "Rejected"].includes(status)) {
      fail(400, "Status must be Accepted or Rejected.");
    }

    const updatedRequest = await runTransaction(
      async (session) => {

        const swapRequest = await SwapRequest.findById(
          req.params.id
        ).session(session);

        if (!swapRequest) {
          fail(404, "Swap request not found.");
        }

        if (swapRequest.status !== "Pending") {
          fail(
            409,
            "This request has already been processed."
          );
        }

        const requestedItem = await Clothing.findById(
          swapRequest.requestedClothing
        ).session(session);

        const offeredItem = await Clothing.findById(
          swapRequest.offeredClothing
        ).session(session);

        if (!requestedItem || !offeredItem) {
          fail(
            404,
            "One or both clothing items were not found."
          );
        }

        // Only requested-item owner can respond
        if (
          String(requestedItem.owner) !==
          String(req.user.id)
        ) {
          fail(
            403,
            "Only the clothing owner can accept or reject this request."
          );
        }

        if (status === "Accepted") {

          const itemIds = [
            requestedItem._id,
            offeredItem._id
          ];

          // Reserve both clothing items
          const result = await Clothing.updateMany(
            {
              _id: { $in: itemIds },
              listingType: "Swap",
              status: "Available"
            },
            {
              $set: { status: "Requested" }
            },
            {
              session,
              runValidators: true
            }
          );

          // Roll back if either item is unavailable
          if (result.modifiedCount !== 2) {
            fail(
              409,
              "One or both clothing items are no longer available."
            );
          }

          // Reject competing pending swap requests
          await SwapRequest.updateMany(
            {
              _id: { $ne: swapRequest._id },
              status: "Pending",
              $or: [
                {
                  requestedClothing: {
                    $in: itemIds
                  }
                },
                {
                  offeredClothing: {
                    $in: itemIds
                  }
                }
              ]
            },
            {
              $set: { status: "Rejected" }
            },
            { session }
          );
        }

        swapRequest.status = status;

        return await swapRequest.save({ session });
      }
    );

    res.json({
      message: `Swap request ${status.toLowerCase()} successfully!`,
      swapRequest: updatedRequest
    });

  } catch (error) {
    handleError(res, error);
  }
});

// Arrange swap handover
router.patch("/:id/handover", authMiddleware, async (req, res) => {
  try {
    const { handoverLocation, handoverDate } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      fail(400, "Invalid swap request ID.");
    }

    const date = new Date(handoverDate);

    if (
      typeof handoverLocation !== "string" ||
      !handoverLocation.trim() ||
      handoverLocation.trim().length > 300 ||
      !handoverDate ||
      Number.isNaN(date.getTime()) ||
      date <= new Date()
    ) {
      fail(400, "Enter a valid location and future handover date.");
    }

    const request = await runTransaction(async (session) => {
      const swap = await SwapRequest.findById(
        req.params.id
      ).session(session);

      if (!swap) {
        fail(404, "Swap request not found.");
      }

      const clothing = await Clothing.findById(
        swap.requestedClothing
      ).session(session);

      if (
        !clothing ||
        String(clothing.owner) !== String(req.user.id)
      ) {
        fail(403, "Only the requested clothing owner can arrange handover.");
      }

      if (
        swap.status !== "Accepted" ||
        swap.ownerConfirmed ||
        swap.requesterConfirmed
      ) {
        fail(409, "Handover details cannot be changed.");
      }

      swap.handoverLocation = handoverLocation.trim();
      swap.handoverDate = date;

      return await swap.save({ session });
    });

    res.json({
      message: "Swap handover arranged successfully!",
      swapRequest: request
    });

  } catch (error) {
    handleError(res, error);
  }
});

// Confirm swap exchange
router.patch("/:id/confirm", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      fail(400, "Invalid swap request ID.");
    }

    const request = await runTransaction(async (session) => {
      const swap = await SwapRequest.findById(
        req.params.id
      ).session(session);

      if (!swap) {
        fail(404, "Swap request not found.");
      }

      const clothing = await Clothing.findById(
        swap.requestedClothing
      ).session(session);

      if (!clothing) {
        fail(404, "Clothing item not found.");
      }

      const isOwner =
        String(clothing.owner) === String(req.user.id);

      const isRequester =
        String(swap.requester) === String(req.user.id);

      if (!isOwner && !isRequester) {
        fail(403, "You are not part of this swap.");
      }

      if (swap.status !== "Accepted") {
        fail(409, "This swap is not awaiting confirmation.");
      }

      if (!swap.handoverLocation || !swap.handoverDate) {
        fail(400, "Arrange the handover first.");
      }

      if (new Date(swap.handoverDate) > new Date()) {
        fail(400, "The scheduled handover time has not arrived.");
      }

      if (isOwner) {
        swap.ownerConfirmed = true;
      } else {
        swap.requesterConfirmed = true;
      }

      // Complete only after both users confirm
      if (
        swap.ownerConfirmed &&
        swap.requesterConfirmed
      ) {
        const result = await Clothing.updateMany(
          {
            _id: {
              $in: [
                swap.requestedClothing,
                swap.offeredClothing
              ]
            },
            listingType: "Swap",
            status: "Requested"
          },
          {
            $set: { status: "Completed" }
          },
          {
            session,
            runValidators: true
          }
        );

        if (result.modifiedCount !== 2) {
          fail(409, "Unable to complete both clothing listings.");
        }

        swap.status = "Completed";
        swap.completedAt = new Date();
      }

      return await swap.save({ session });
    });

    res.json({
      message:
        request.status === "Completed"
          ? "Swap completed successfully!"
          : "Confirmation saved. Waiting for the other user.",
      swapRequest: request
    });

  } catch (error) {
    handleError(res, error);
  }
});

// Cancel a swap before exchange confirmation
router.patch("/:id/cancel", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      fail(400, "Invalid swap request ID.");
    }

    await runTransaction(async (session) => {
      const swap = await SwapRequest.findById(
        req.params.id
      ).session(session);

      if (!swap) {
        fail(404, "Swap request not found.");
      }

      const clothing = await Clothing.findById(
        swap.requestedClothing
      ).session(session);

      if (!clothing) {
        fail(404, "Clothing item not found.");
      }

      const isOwner =
        String(clothing.owner) === String(req.user.id);

      const isRequester =
        String(swap.requester) === String(req.user.id);

      if (!isOwner && !isRequester) {
        fail(403, "You are not part of this swap.");
      }

      if (!["Pending", "Accepted"].includes(swap.status)) {
        fail(409, "This swap cannot be cancelled.");
      }

      if (swap.status === "Pending" && !isRequester) {
        fail(403, "The owner must decline pending requests.");
      }

      if (swap.ownerConfirmed || swap.requesterConfirmed) {
        fail(409, "Cancellation is unavailable after exchange confirmation.");
      }

      if (swap.status === "Accepted") {
        const result = await Clothing.updateMany(
          {
            _id: {
              $in: [
                swap.requestedClothing,
                swap.offeredClothing
              ]
            },
            status: "Requested",
            listingType: "Swap"
          },
          {
            $set: { status: "Available" }
          },
          {
            session,
            runValidators: true
          }
        );

        if (result.modifiedCount !== 2) {
          fail(409, "Unable to release both clothing listings.");
        }
      }

      swap.status = "Cancelled";

      await swap.save({ session });
    });

    res.json({
      message: "Swap cancelled successfully!"
    });

  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;