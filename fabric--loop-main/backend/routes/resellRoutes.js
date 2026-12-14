const express = require("express");
const mongoose = require("mongoose");

const ResellRequest = require("../models/ResellRequest");
const Clothing = require("../models/Clothing");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const sameId = (a, b) => String(a) === String(b);

const fail = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  throw error;
};

const handleError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({
      message: "An active purchase request already exists."
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: error.message
    });
  }

  return res.status(error.statusCode || 500).json({
    message: error.statusCode
      ? error.message
      : "Something went wrong with the purchase request."
  });
};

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

// SEND PURCHASE REQUEST

router.post("/", authMiddleware, async (req, res) => {
  try {
    const { clothingId } = req.body;
    const buyerId = req.user.id;

    if (!mongoose.isValidObjectId(clothingId)) {
      fail(400, "Invalid clothing item.");
    }

    const request = await runTransaction(async (session) => {
      const clothing = await Clothing.findOneAndUpdate(
        {
          _id: clothingId,
          listingType: "Resell",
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

      if (!clothing) {
        fail(404, "This item is no longer available.");
      }

      if (sameId(clothing.owner, buyerId)) {
        fail(400, "You cannot purchase your own listing.");
      }

      const existing = await ResellRequest.findOne({
        clothing: clothingId,
        buyer: buyerId,
        status: { $in: ["Pending", "Accepted"] }
      }).session(session);

      if (existing) {
        fail(409, "You already requested this item.");
      }

      if (
        !Number.isFinite(clothing.price) ||
        clothing.price < 1
      ) {
        fail(400, "This item has an invalid selling price.");
      }

      const [created] = await ResellRequest.create(
        [
          {
            clothing: clothing._id,
            seller: clothing.owner,
            buyer: buyerId,
            sellingPrice: clothing.price
          }
        ],
        { session }
      );

      return created;
    });

    res.status(201).json({
      message: "Purchase request sent successfully!",
      resellRequest: request
    });

  } catch (error) {
    handleError(res, error);
  }
});

// GET INCOMING AND OUTGOING PURCHASE REQUESTS

router.get("/", authMiddleware, async (req, res) => {
  try {
    const requests = await ResellRequest.find({
      $or: [
        { seller: req.user.id },
        { buyer: req.user.id }
      ]
    })
      .populate("clothing")
      .populate("seller", "name")
      .populate("buyer", "name")
      .sort({ createdAt: -1 });

    res.json(requests);

  } catch (error) {
    handleError(res, error);
  }
});

// ACCEPT OR REJECT PURCHASE REQUEST

router.patch("/:id", authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      fail(400, "Invalid request.");
    }

    if (!["Accepted", "Rejected"].includes(status)) {
      fail(400, "Invalid request status.");
    }

    await runTransaction(async (session) => {
      const request = await ResellRequest.findById(
        req.params.id
      ).session(session);

      if (!request) {
        fail(404, "Purchase request not found.");
      }

      if (!sameId(request.seller, req.user.id)) {
        fail(403, "Only the seller can update this request.");
      }

      if (request.status !== "Pending") {
        fail(409, "This request has already been updated.");
      }

      if (status === "Accepted") {
        const clothing = await Clothing.findOneAndUpdate(
          {
            _id: request.clothing,
            owner: req.user.id,
            listingType: "Resell",
            status: "Available"
          },
          {
            $set: { status: "Requested" }
          },
          {
            new: true,
            session
          }
        );

        if (!clothing) {
          fail(409, "This item is no longer available.");
        }

        // Reject other pending requests for this item
        await ResellRequest.updateMany(
          {
            clothing: request.clothing,
            _id: { $ne: request._id },
            status: "Pending"
          },
          {
            $set: { status: "Rejected" }
          },
          { session }
        );
      }

      request.status = status;

      await request.save({ session });
    });

    res.json({
      message: `Purchase request ${status.toLowerCase()} successfully.`
    });

  } catch (error) {
    handleError(res, error);
  }
});

// ARRANGE HANDOVER

router.patch(
  "/:id/handover",
  authMiddleware,
  async (req, res) => {
    try {
      const {
        handoverLocation,
        handoverDate
      } = req.body;

      if (!mongoose.isValidObjectId(req.params.id)) {
        fail(400, "Invalid request.");
      }

      if (
        typeof handoverLocation !== "string" ||
        !handoverLocation.trim() ||
        handoverLocation.trim().length > 300
      ) {
        fail(400, "Enter a valid handover location.");
      }

      const date = new Date(handoverDate);

      if (
        typeof handoverDate !== "string" ||
        Number.isNaN(date.getTime()) ||
        date <= new Date()
      ) {
        fail(400, "Choose a future handover date and time.");
      }

      const request = await ResellRequest.findOneAndUpdate(
        {
          _id: req.params.id,
          seller: req.user.id,
          status: "Accepted",
          sellerPaymentConfirmed: false,
          buyerPaymentConfirmed: false,
          sellerHandoverConfirmed: false,
          buyerHandoverConfirmed: false
        },
        {
          $set: {
            handoverLocation: handoverLocation.trim(),
            handoverDate: date
          }
        },
        {
          new: true,
          runValidators: true
        }
      );

      if (!request) {
        fail(409, "Handover details cannot be updated.");
      }

      res.json({
        message: "Handover arranged successfully!",
        resellRequest: request
      });

    } catch (error) {
      handleError(res, error);
    }
  }
);

// CONFIRM PAYMENT OR CLOTHING HANDOVER

router.patch(
  "/:id/confirm",
  authMiddleware,
  async (req, res) => {
    try {
      const { action } = req.body;

      if (!mongoose.isValidObjectId(req.params.id)) {
        fail(400, "Invalid request.");
      }

      if (!["payment", "handover"].includes(action)) {
        fail(400, "Invalid confirmation action.");
      }

      const status = await runTransaction(
        async (session) => {
          const request = await ResellRequest.findById(
            req.params.id
          ).session(session);

          if (!request) {
            fail(404, "Purchase request not found.");
          }

          const isSeller = sameId(
            request.seller,
            req.user.id
          );

          const isBuyer = sameId(
            request.buyer,
            req.user.id
          );

          if (!isSeller && !isBuyer) {
            fail(403, "You are not part of this purchase.");
          }

          if (request.status !== "Accepted") {
            fail(409, "This purchase is not active.");
          }

          if (
            !request.handoverLocation ||
            !request.handoverDate
          ) {
            fail(400, "Arrange the handover first.");
          }

          if (new Date(request.handoverDate) > new Date()) {
            fail(400, "Wait until the scheduled handover time.");
          }

          // Payment confirmation

          if (action === "payment") {
            if (isSeller) {
              request.sellerPaymentConfirmed = true;
            } else {
              request.buyerPaymentConfirmed = true;
            }
          }

          // Clothing handover confirmation

          if (action === "handover") {
            if (
              !request.sellerPaymentConfirmed ||
              !request.buyerPaymentConfirmed
            ) {
              fail(400, "Both users must confirm payment first.");
            }

            if (isSeller) {
              request.sellerHandoverConfirmed = true;
            } else {
              request.buyerHandoverConfirmed = true;
            }
          }

          // Complete the sale

          if (
            request.sellerPaymentConfirmed &&
            request.buyerPaymentConfirmed &&
            request.sellerHandoverConfirmed &&
            request.buyerHandoverConfirmed
          ) {
            const clothing = await Clothing.findOneAndUpdate(
              {
                _id: request.clothing,
                owner: request.seller,
                listingType: "Resell",
                status: "Requested"
              },
              {
                $set: { status: "Completed" }
              },
              {
                new: true,
                session
              }
            );

            if (!clothing) {
              fail(409, "Unable to complete this sale.");
            }

            request.status = "Completed";
            request.completedAt = new Date();
          }

          await request.save({ session });

          return request.status;
        }
      );

      res.json({
        message:
          status === "Completed"
            ? "Sale completed successfully!"
            : "Confirmation saved successfully!",
        status
      });

    } catch (error) {
      handleError(res, error);
    }
  }
);

// CANCEL PURCHASE REQUEST

router.patch(
  "/:id/cancel",
  authMiddleware,
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        fail(400, "Invalid request.");
      }

      await runTransaction(async (session) => {
        const request = await ResellRequest.findById(
          req.params.id
        ).session(session);

        if (!request) {
          fail(404, "Purchase request not found.");
        }

        const isSeller = sameId(
          request.seller,
          req.user.id
        );

        const isBuyer = sameId(
          request.buyer,
          req.user.id
        );

        if (!isSeller && !isBuyer) {
          fail(403, "You cannot cancel this purchase.");
        }

        if (
          !["Pending", "Accepted"].includes(request.status)
        ) {
          fail(409, "This purchase cannot be cancelled.");
        }

        if (request.status === "Pending" && !isBuyer) {
          fail(403, "The seller must decline pending requests.");
        }

        if (
          request.sellerPaymentConfirmed ||
          request.buyerPaymentConfirmed ||
          request.sellerHandoverConfirmed ||
          request.buyerHandoverConfirmed
        ) {
          fail(409, "Cannot cancel after payment or handover confirmation.");
        }

        if (request.status === "Accepted") {
          const clothing = await Clothing.findOneAndUpdate(
            {
              _id: request.clothing,
              owner: request.seller,
              listingType: "Resell",
              status: "Requested"
            },
            {
              $set: { status: "Available" }
            },
            {
              new: true,
              session
            }
          );

          if (!clothing) {
            fail(409, "Unable to release this clothing item.");
          }
        }

        request.status = "Cancelled";

        await request.save({ session });
      });

      res.json({
        message: "Purchase request cancelled successfully."
      });

    } catch (error) {
      handleError(res, error);
    }
  }
);

module.exports = router;