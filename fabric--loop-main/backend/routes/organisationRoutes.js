
const express = require("express");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// APPLY FOR ORGANISATION VERIFICATION
router.post("/apply", authMiddleware, async (req, res) => {
  try {
    const {
      organisationName,
      description,
      contactEmail,
      website = "",
      address
    } = req.body;

    const requiredFields = [
      organisationName,
      description,
      contactEmail,
      address
    ];

    if (
      requiredFields.some(
        (field) =>
          typeof field !== "string" || !field.trim()
      ) ||
      typeof website !== "string"
    ) {
      return res.status(400).json({
        message: "Please fill in all required organisation details."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      return res.status(400).json({
        message: "Please enter a valid contact email."
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    if (user.verificationStatus === "Pending") {
      return res.status(409).json({
        message: "Your application is already under review."
      });
    }

    if (user.verificationStatus === "Verified") {
      return res.status(409).json({
        message: "Your organisation is already verified."
      });
    }

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: req.user.id,
        verificationStatus: {
          $nin: ["Pending", "Verified"]
        }
      },
      {
        $set: {
          organisation: {
            name: organisationName.trim(),
            description: description.trim(),
            contactEmail: contactEmail.trim().toLowerCase(),
            website: website.trim(),
            address: address.trim()
          },
          verificationStatus: "Pending",
          verificationNote: "",
          verificationReviewedAt: null
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedUser) {
      return res.status(409).json({
        message: "Your application status has already changed."
      });
    }

    res.status(201).json({
      message: "Organisation application submitted successfully!",
      verificationStatus: updatedUser.verificationStatus
    });

  } catch (error) {
    console.error("Organisation application error:", error);

    res.status(500).json({
      message: "Could not submit organisation application."
    });
  }
});

// CHECK APPLICATION STATUS
router.get("/status", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "organisation verificationStatus verificationNote verificationReviewedAt"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    res.json({
      organisation: user.organisation,
      verificationStatus: user.verificationStatus,
      verificationNote: user.verificationNote,
      verificationReviewedAt: user.verificationReviewedAt
    });

  } catch (error) {
    console.error("Verification status error:", error);

    res.status(500).json({
      message: "Could not retrieve verification status."
    });
  }
});

module.exports = router;
