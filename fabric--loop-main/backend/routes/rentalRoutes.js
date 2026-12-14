const express = require("express");
const mongoose = require("mongoose");
const RentalRequest = require("../models/RentalRequest");
const Clothing = require("../models/Clothing");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const DAY = 24 * 60 * 60 * 1000;

const sameId = (a, b) => String(a) === String(b);

const fail = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  throw error;
};

const handleError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({
      message: "An active rental request already exists."
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: error.message
    });
  }

  if (!error.statusCode) {
    console.error(error);
  }

  return res.status(error.statusCode || 500).json({
    message: error.statusCode
      ? error.message
      : "Something went wrong."
  });
};

const transaction = async (callback) => {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(
      () => callback(session)
    );
  } finally {
    await session.endSession();
  }
};

const parseDate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
};

const today = () => {
  return new Date(
    new Date().toISOString().slice(0, 10)
  );
};

// CREATE RENTAL REQUEST

router.post("/", authMiddleware, async (req, res) => {
  try {
    const { clothingId, startDate, endDate } = req.body;

    if (!mongoose.isValidObjectId(clothingId)) {
      fail(400, "Invalid clothing ID.");
    }

    const start = parseDate(startDate);
    const end = parseDate(endDate);

    if (!start || !end) {
      fail(400, "Please enter valid rental dates.");
    }

    if (start < today() || end < start) {
      fail(400, "Please select valid future rental dates.");
    }

    const rentalDays =
      Math.round((end - start) / DAY) + 1;

    if (rentalDays > 30) {
      fail(400, "Maximum rental duration is 30 days.");
    }

    const rentalRequest = await transaction(
      async (session) => {
        const clothing = await Clothing.findOneAndUpdate(
          {
            _id: clothingId,
            listingType: "Rent",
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
          fail(404, "This clothing is not available for rent.");
        }

        if (sameId(clothing.owner, req.user.id)) {
          fail(400, "You cannot rent your own clothing.");
        }

        const existing = await RentalRequest.findOne({
          clothing: clothingId,
          renter: req.user.id,
          status: {
            $in: ["Pending", "Accepted", "Rented"]
          }
        }).session(session);

        if (existing) {
          fail(409, "You already have an active rental request.");
        }

        const pricePerDay = clothing.price;
        const securityDeposit = clothing.securityDeposit;

        if (
          !Number.isFinite(pricePerDay) ||
          !Number.isFinite(securityDeposit) ||
          pricePerDay < 1 ||
          securityDeposit < 1
        ) {
          fail(400, "Invalid rental pricing.");
        }

        const rentalAmount =
          Math.round(pricePerDay * rentalDays * 100) / 100;

        const totalAmount =
          Math.round(
            (rentalAmount + securityDeposit) * 100
          ) / 100;

        const [request] = await RentalRequest.create(
          [
            {
              clothing: clothingId,
              owner: clothing.owner,
              renter: req.user.id,
              startDate: start,
              endDate: end,
              rentalDays,
              pricePerDay,
              rentalAmount,
              securityDeposit,
              totalAmount
            }
          ],
          { session }
        );

        return request;
      }
    );

    res.status(201).json({
      message: "Rental request sent successfully!",
      rentalRequest
    });

  } catch (error) {
    handleError(res, error);
  }
});

// GET INCOMING AND OUTGOING REQUESTS

router.get("/", authMiddleware, async (req, res) => {
  try {
    const requests = await RentalRequest.find({
      $or: [
        { owner: req.user.id },
        { renter: req.user.id }
      ]
    })
      .populate("clothing")
      .populate("owner", "name")
      .populate("renter", "name")
      .sort({ createdAt: -1 });

    res.json(requests);

  } catch (error) {
    handleError(res, error);
  }
});

// ACCEPT OR REJECT REQUEST

router.patch("/:id", authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      fail(400, "Invalid request ID.");
    }

    if (!["Accepted", "Rejected"].includes(status)) {
      fail(400, "Invalid request status.");
    }

    await transaction(async (session) => {
      const request = await RentalRequest.findById(
        req.params.id
      ).session(session);

      if (!request) {
        fail(404, "Rental request not found.");
      }

      if (!sameId(request.owner, req.user.id)) {
        fail(403, "Only the owner can respond.");
      }

      if (request.status !== "Pending") {
        fail(400, "This request has already been processed.");
      }

      if (status === "Accepted") {
        if (request.startDate < today()) {
          fail(400, "The requested rental dates have expired.");
        }

        const clothing = await Clothing.findOneAndUpdate(
          {
            _id: request.clothing,
            owner: req.user.id,
            listingType: "Rent",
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
          fail(409, "Clothing is no longer available.");
        }

        await RentalRequest.updateMany(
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
      message: `Rental request ${status.toLowerCase()} successfully!`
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
      const { handoverLocation, handoverDate } = req.body;

      if (!mongoose.isValidObjectId(req.params.id)) {
        fail(400, "Invalid request ID.");
      }

      if (
        typeof handoverLocation !== "string" ||
        !handoverLocation.trim() ||
        handoverLocation.trim().length > 300 ||
        typeof handoverDate !== "string"
      ) {
        fail(400, "Enter valid handover details.");
      }

      const date = new Date(handoverDate);

      if (
        Number.isNaN(date.getTime()) ||
        date.getTime() <= Date.now()
      ) {
        fail(400, "Select a future handover date.");
      }

      await transaction(async (session) => {
        const request = await RentalRequest.findById(
          req.params.id
        ).session(session);

        if (!request) {
          fail(404, "Request not found.");
        }

        if (!sameId(request.owner, req.user.id)) {
          fail(403, "Only the owner can arrange handover.");
        }

        if (
          request.status !== "Accepted" ||
          request.ownerPaymentConfirmed ||
          request.renterPaymentConfirmed ||
          request.ownerHandoverConfirmed ||
          request.renterHandoverConfirmed
        ) {
          fail(400, "Handover details cannot be changed now.");
        }

        const handoverDay = parseDate(
          date.toISOString().slice(0, 10)
        );

        if (
          handoverDay < request.startDate ||
          handoverDay > request.endDate
        ) {
          fail(400, "Handover must be within the rental dates.");
        }

        request.handoverLocation =
          handoverLocation.trim();

        request.handoverDate = date;

        await request.save({ session });
      });

      res.json({
        message: "Handover details saved successfully!"
      });

    } catch (error) {
      handleError(res, error);
    }
  }
);

// PAYMENT, HANDOVER, RETURN AND REFUND CONFIRMATIONS

router.patch(
  "/:id/confirm",
  authMiddleware,
  async (req, res) => {
    try {
      const { action } = req.body;

      if (!mongoose.isValidObjectId(req.params.id)) {
        fail(400, "Invalid request ID.");
      }

      if (
        !["payment", "handover", "return", "refund"]
          .includes(action)
      ) {
        fail(400, "Invalid confirmation action.");
      }

      const result = await transaction(
        async (session) => {
          const request = await RentalRequest.findById(
            req.params.id
          ).session(session);

          if (!request) {
            fail(404, "Rental request not found.");
          }

          const isOwner = sameId(
            request.owner,
            req.user.id
          );

          const isRenter = sameId(
            request.renter,
            req.user.id
          );

          if (!isOwner && !isRenter) {
            fail(403, "You are not part of this rental.");
          }

          if (action === "payment") {
            if (request.status !== "Accepted") {
              fail(400, "Rental must be accepted first.");
            }

            if (
              !request.handoverLocation ||
              !request.handoverDate
            ) {
              fail(400, "Arrange handover first.");
            }

            if (request.handoverDate > new Date()) {
              fail(400, "Wait until the scheduled handover.");
            }

            if (isOwner) {
              request.ownerPaymentConfirmed = true;
            } else {
              request.renterPaymentConfirmed = true;
            }
          }

          if (action === "handover") {
            if (
              request.status !== "Accepted" ||
              !request.ownerPaymentConfirmed ||
              !request.renterPaymentConfirmed
            ) {
              fail(400, "Both users must confirm payment first.");
            }

            if (isOwner) {
              request.ownerHandoverConfirmed = true;
            } else {
              request.renterHandoverConfirmed = true;
            }

            if (
              request.ownerHandoverConfirmed &&
              request.renterHandoverConfirmed
            ) {
              request.status = "Rented";
            }
          }

          if (action === "return") {
            if (request.status !== "Rented") {
              fail(400, "Clothing must be rented first.");
            }

            if (isOwner) {
              request.ownerReturnConfirmed = true;
            } else {
              request.renterReturnConfirmed = true;
            }
          }

          if (action === "refund") {
            if (
              request.status !== "Rented" ||
              !request.ownerReturnConfirmed ||
              !request.renterReturnConfirmed
            ) {
              fail(400, "Both users must confirm the return first.");
            }

            if (isOwner) {
              request.ownerRefundConfirmed = true;
            } else {
              request.renterRefundConfirmed = true;
            }

            if (
              request.ownerRefundConfirmed &&
              request.renterRefundConfirmed
            ) {
              const clothing = await Clothing.findOneAndUpdate(
                {
                  _id: request.clothing,
                  owner: request.owner,
                  listingType: "Rent",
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
                fail(409, "Unable to release the clothing listing.");
              }

              request.status = "Completed";
              request.completedAt = new Date();
            }
          }

          await request.save({ session });

          return request.status;
        }
      );

      res.json({
        message:
          result === "Completed"
            ? "Rental completed successfully!"
            : "Confirmation saved successfully!",
        status: result
      });

    } catch (error) {
      handleError(res, error);
    }
  }
);

// CANCEL RENTAL

router.patch(
  "/:id/cancel",
  authMiddleware,
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        fail(400, "Invalid request ID.");
      }

      await transaction(async (session) => {
        const request = await RentalRequest.findById(
          req.params.id
        ).session(session);

        if (!request) {
          fail(404, "Rental request not found.");
        }

        const isOwner = sameId(
          request.owner,
          req.user.id
        );

        const isRenter = sameId(
          request.renter,
          req.user.id
        );

        if (!isOwner && !isRenter) {
          fail(403, "Not authorised.");
        }

        if (
          !["Pending", "Accepted"].includes(request.status)
        ) {
          fail(400, "This rental cannot be cancelled.");
        }

        if (request.status === "Pending" && !isRenter) {
          fail(400, "The owner must decline a pending request.");
        }

        if (
          request.ownerPaymentConfirmed ||
          request.renterPaymentConfirmed ||
          request.ownerHandoverConfirmed ||
          request.renterHandoverConfirmed
        ) {
          fail(400, "Cancellation is unavailable after payment or handover.");
        }

        if (request.status === "Accepted") {
          const clothing = await Clothing.findOneAndUpdate(
            {
              _id: request.clothing,
              owner: request.owner,
              listingType: "Rent",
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
            fail(409, "Unable to release clothing.");
          }
        }

        request.status = "Cancelled";

        await request.save({ session });
      });

      res.json({
        message: "Rental cancelled successfully!"
      });

    } catch (error) {
      handleError(res, error);
    }
  }
);

module.exports = router;