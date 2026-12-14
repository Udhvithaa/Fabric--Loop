const express = require("express");
const mongoose = require("mongoose");

const DonationRequest = require("../models/DonationRequest");
const Clothing = require("../models/Clothing");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const MAX_ACTIVE_REQUESTS = 5;

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const handleError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({
      message:
        "An active request already exists or this item has already been accepted.",
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: error.message,
    });
  }

  if (error.statusCode) {
    return res.status(error.statusCode).json({
      message: error.message,
    });
  }

  console.error("Donation error:", error);

  return res.status(500).json({
    message: "Something went wrong. Please try again.",
  });
};

const isValidId = (id) => {
  return mongoose.isValidObjectId(id);
};

const sameId = (first, second) => {
  return String(first) === String(second);
};

// ==========================================
// 1. CREATE DONATION REQUEST
// ==========================================

router.post("/", authMiddleware, async (req, res) => {
  let session;

  try {
    const {
      clothingId,
      reason,
      noResaleAgreement,
      requesterType = "Individual",
      organisationName = "",
      darpanId = "",
      organisationWebsite = "",
    } = req.body;

    const requesterId = req.user.id;

    // Validate requester type

    if (!["Individual", "NGO"].includes(requesterType)) {
      throw createError(
        400,
        "Invalid requester type."
      );
    }

    // Validate NGO details

    if (requesterType === "NGO") {
      if (
        typeof organisationName !== "string" ||
        !organisationName.trim() ||
        typeof darpanId !== "string" ||
        !darpanId.trim() ||
        typeof organisationWebsite !== "string" ||
        !organisationWebsite.trim()
      ) {
        throw createError(
          400,
          "Please provide all NGO details."
        );
      }

      if (organisationName.trim().length > 200) {
        throw createError(
          400,
          "Organisation name must not exceed 200 characters."
        );
      }

      if (darpanId.trim().length > 50) {
        throw createError(
          400,
          "Darpan ID must not exceed 50 characters."
        );
      }

      if (organisationWebsite.trim().length > 500) {
        throw createError(
          400,
          "Website URL must not exceed 500 characters."
        );
      }

      try {
        const url = new URL(
          organisationWebsite.trim()
        );

        if (
          !["https:", "http:"].includes(url.protocol) ||
          url.username ||
          url.password
        ) {
          throw new Error("Invalid URL");
        }
      } catch {
        throw createError(
          400,
          "Please enter a valid NGO website URL."
        );
      }
    }

    // Validate clothing ID

    if (!isValidId(clothingId)) {
      throw createError(
        400,
        "Invalid clothing ID."
      );
    }

    // Validate reason

    if (
      typeof reason !== "string" ||
      !reason.trim()
    ) {
      throw createError(
        400,
        "Please provide a reason for requesting this donation."
      );
    }

    if (reason.trim().length > 500) {
      throw createError(
        400,
        "Reason must not exceed 500 characters."
      );
    }

    // Validate no-resale agreement

    if (noResaleAgreement !== true) {
      throw createError(
        400,
        "You must agree not to resell donated clothes."
      );
    }

    session = await mongoose.startSession();

    let donationRequest;

    await session.withTransaction(async () => {

      // Lock the requester document

      const User = mongoose.model("User");

      const requester = await User.findOneAndUpdate(
        { _id: requesterId },
        { $currentDate: { updatedAt: true } },
        {
          new: true,
          session,
        }
      );

      if (!requester) {
        throw createError(
          404,
          "User not found."
        );
      }

      // Check clothing availability

      const clothing = await Clothing.findOneAndUpdate(
        {
          _id: clothingId,
          listingType: "Donate",
          status: "Available",
        },
        {
          $currentDate: { updatedAt: true },
        },
        {
          new: true,
          session,
        }
      );

      if (!clothing) {
        throw createError(
          409,
          "This clothing item is not available for donation."
        );
      }

      // Prevent requesting own clothing

      if (sameId(clothing.owner, requesterId)) {
        throw createError(
          400,
          "You cannot request your own clothing."
        );
      }

      // Prevent duplicate active requests

      const existingRequest =
        await DonationRequest.findOne({
          clothing: clothingId,
          requester: requesterId,
          status: {
            $in: ["Pending", "Accepted"],
          },
        }).session(session);

      if (existingRequest) {
        throw createError(
          409,
          "You already have an active request for this item."
        );
      }

      // Check active request limit

      const activeRequests =
        await DonationRequest.countDocuments({
          requester: requesterId,
          status: {
            $in: ["Pending", "Accepted"],
          },
        }).session(session);

      if (activeRequests >= MAX_ACTIVE_REQUESTS) {
        throw createError(
          429,
          "You can have a maximum of 5 active donation requests. Complete or cancel an existing request first."
        );
      }

      // Create Individual or NGO donation request

      const createdRequests =
        await DonationRequest.create(
          [
            {
              clothing: clothingId,
              donor: clothing.owner,
              requester: requesterId,

              requesterType,

              organisationName:
                requesterType === "NGO"
                  ? organisationName.trim()
                  : "",

              darpanId:
                requesterType === "NGO"
                  ? darpanId.trim()
                  : "",

              organisationWebsite:
                requesterType === "NGO"
                  ? organisationWebsite.trim()
                  : "",

              reason: reason.trim(),

              noResaleAgreement: true,

              status: "Pending",
            },
          ],
          { session }
        );

      donationRequest = createdRequests[0];
    });

    return res.status(201).json({
      message: "Donation request sent successfully!",
      donationRequest,
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// ==========================================
// 2. GET MY DONATION REQUESTS
// ==========================================

router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const requests = await DonationRequest.find({
      $or: [
        { donor: userId },
        { requester: userId },
      ],
    })
      .populate("clothing")
      .populate("donor", "name")
      .populate("requester", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json(requests);

  } catch (error) {
    return handleError(res, error);
  }
});

// ==========================================
// 3. ACCEPT OR REJECT DONATION REQUEST
// ==========================================

router.patch("/:id", authMiddleware, async (req, res) => {
  let session;

  try {
    const { id } = req.params;

    const {
      status,
      ngoCrossChecked,
    } = req.body;

    const userId = req.user.id;

    if (!isValidId(id)) {
      throw createError(
        400,
        "Invalid donation request ID."
      );
    }

    if (!["Accepted", "Rejected"].includes(status)) {
      throw createError(
        400,
        "Status must be Accepted or Rejected."
      );
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      const request =
        await DonationRequest.findById(id)
          .session(session);

      if (!request) {
        throw createError(
          404,
          "Donation request not found."
        );
      }

      // Only donor can accept or reject

      if (!sameId(request.donor, userId)) {
        throw createError(
          403,
          "Only the donor can accept or reject this request."
        );
      }

      if (request.status !== "Pending") {
        throw createError(
          409,
          "This request has already been processed."
        );
      }

      if (status === "Accepted") {

        // Require donor acknowledgment for NGO requests

        if (
          request.requesterType === "NGO" &&
          ngoCrossChecked !== true
        ) {
          throw createError(
            400,
            "Please cross-check the NGO details before accepting."
          );
        }

        // Update clothing availability

        const clothing =
          await Clothing.findOneAndUpdate(
            {
              _id: request.clothing,
              owner: userId,
              listingType: "Donate",
              status: "Available",
            },
            {
              $set: {
                status: "Requested",
              },
            },
            {
              new: true,
              session,
            }
          );

        if (!clothing) {
          throw createError(
            409,
            "This clothing item is no longer available."
          );
        }

        // Reject other pending requests
        // for the same clothing item

        await DonationRequest.updateMany(
          {
            clothing: request.clothing,
            _id: { $ne: request._id },
            status: "Pending",
          },
          {
            $set: {
              status: "Rejected",
            },
          },
          { session }
        );
      }

      request.status = status;

      await request.save({ session });
    });

    return res.status(200).json({
      message:
        status === "Accepted"
          ? "Donation request accepted successfully!"
          : "Donation request rejected successfully!",
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// ==========================================
// 4. SET HANDOVER DETAILS
// ==========================================

router.patch(
  "/:id/handover",
  authMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;

      const {
        handoverLocation,
        handoverDate,
      } = req.body;

      const userId = req.user.id;

      if (!isValidId(id)) {
        throw createError(
          400,
          "Invalid donation request ID."
        );
      }

      if (
        typeof handoverLocation !== "string" ||
        !handoverLocation.trim()
      ) {
        throw createError(
          400,
          "Please enter a handover location."
        );
      }

      if (handoverLocation.trim().length > 300) {
        throw createError(
          400,
          "Location must not exceed 300 characters."
        );
      }

      if (
        typeof handoverDate !== "string" ||
        !handoverDate.trim()
      ) {
        throw createError(
          400,
          "Please select a handover date."
        );
      }

      const date = new Date(handoverDate);

      if (Number.isNaN(date.getTime())) {
        throw createError(
          400,
          "Invalid handover date."
        );
      }

      if (date.getTime() <= Date.now()) {
        throw createError(
          400,
          "Handover date must be in the future."
        );
      }

      const request =
        await DonationRequest.findOneAndUpdate(
          {
            _id: id,
            donor: userId,
            status: "Accepted",
            donorConfirmed: false,
            receiverConfirmed: false,
          },
          {
            $set: {
              handoverLocation:
                handoverLocation.trim(),

              handoverDate: date,
            },
          },
          {
            new: true,
            runValidators: true,
          }
        );

      if (!request) {
        throw createError(
          409,
          "You cannot update the handover details for this request."
        );
      }

      return res.status(200).json({
        message:
          "Handover details saved successfully!",

        donationRequest: request,
      });

    } catch (error) {
      return handleError(res, error);
    }
  }
);

// ==========================================
// 5. CONFIRM CLOTHING HANDOVER
// ==========================================

router.patch(
  "/:id/confirm",
  authMiddleware,
  async (req, res) => {
    let session;

    try {
      const { id } = req.params;
      const userId = req.user.id;

      if (!isValidId(id)) {
        throw createError(
          400,
          "Invalid donation request ID."
        );
      }

      session = await mongoose.startSession();

      let completed = false;

      await session.withTransaction(async () => {

        completed = false;

        const request =
          await DonationRequest.findById(id)
            .session(session);

        if (!request) {
          throw createError(
            404,
            "Donation request not found."
          );
        }

        const isDonor =
          sameId(request.donor, userId);

        const isReceiver =
          sameId(request.requester, userId);

        if (!isDonor && !isReceiver) {
          throw createError(
            403,
            "You are not authorised to confirm this donation."
          );
        }

        if (request.status !== "Accepted") {
          throw createError(
            409,
            "Only accepted donations can be confirmed."
          );
        }

        if (
          !request.handoverLocation ||
          !request.handoverDate
        ) {
          throw createError(
            400,
            "Handover details must be arranged first."
          );
        }

        if (
          new Date(request.handoverDate).getTime() >
          Date.now()
        ) {
          throw createError(
            400,
            "You can confirm the donation after the scheduled handover time."
          );
        }

        // Donor confirmation

        if (isDonor) {

          if (request.donorConfirmed) {
            throw createError(
              409,
              "You have already confirmed this donation."
            );
          }

          request.donorConfirmed = true;
        }

        // Receiver confirmation

        if (isReceiver) {

          if (request.receiverConfirmed) {
            throw createError(
              409,
              "You have already confirmed this donation."
            );
          }

          request.receiverConfirmed = true;
        }

        // Complete only when both users confirm

        if (
          request.donorConfirmed &&
          request.receiverConfirmed
        ) {

          const clothing =
            await Clothing.findOneAndUpdate(
              {
                _id: request.clothing,
                owner: request.donor,
                listingType: "Donate",
                status: "Requested",
              },
              {
                $set: {
                  status: "Completed",
                },
              },
              {
                new: true,
                session,
              }
            );

          if (!clothing) {
            throw createError(
              409,
              "Unable to complete this clothing donation."
            );
          }

          request.status = "Completed";
          request.completedAt = new Date();

          completed = true;
        }

        await request.save({ session });
      });

      return res.status(200).json({
        message: completed
          ? "Donation completed successfully!"
          : "Confirmation saved. Waiting for the other user.",

        completed,
      });

    } catch (error) {
      return handleError(res, error);

    } finally {
      if (session) {
        await session.endSession();
      }
    }
  }
);

// ==========================================
// 6. CANCEL DONATION REQUEST
// ==========================================

router.patch(
  "/:id/cancel",
  authMiddleware,
  async (req, res) => {
    let session;

    try {
      const { id } = req.params;
      const userId = req.user.id;

      if (!isValidId(id)) {
        throw createError(
          400,
          "Invalid donation request ID."
        );
      }

      session = await mongoose.startSession();

      await session.withTransaction(async () => {

        const request =
          await DonationRequest.findById(id)
            .session(session);

        if (!request) {
          throw createError(
            404,
            "Donation request not found."
          );
        }

        const isDonor =
          sameId(request.donor, userId);

        const isReceiver =
          sameId(request.requester, userId);

        if (!isDonor && !isReceiver) {
          throw createError(
            403,
            "You are not authorised to cancel this donation."
          );
        }

        if (
          !["Pending", "Accepted"].includes(
            request.status
          )
        ) {
          throw createError(
            409,
            "This donation request cannot be cancelled."
          );
        }

        if (
          request.status === "Pending" &&
          !isReceiver
        ) {
          throw createError(
            403,
            "The donor must reject a pending request instead."
          );
        }

        if (
          request.donorConfirmed ||
          request.receiverConfirmed
        ) {
          throw createError(
            409,
            "This donation cannot be cancelled after handover confirmation."
          );
        }

        // Make clothing available again if
        // an accepted donation is cancelled

        if (request.status === "Accepted") {

          const clothing =
            await Clothing.findOneAndUpdate(
              {
                _id: request.clothing,
                owner: request.donor,
                listingType: "Donate",
                status: "Requested",
              },
              {
                $set: {
                  status: "Available",
                },
              },
              {
                new: true,
                session,
              }
            );

          if (!clothing) {
            throw createError(
              409,
              "Unable to restore clothing availability."
            );
          }
        }

        request.status = "Cancelled";

        await request.save({ session });
      });

      return res.status(200).json({
        message:
          "Donation request cancelled successfully!",
      });

    } catch (error) {
      return handleError(res, error);

    } finally {
      if (session) {
        await session.endSession();
      }
    }
  }
);

module.exports = router;