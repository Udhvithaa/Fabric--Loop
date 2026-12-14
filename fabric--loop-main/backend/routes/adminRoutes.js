
const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// CHECK ADMIN PERMISSION
const adminOnly = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("role");

    if (!user || user.role !== "admin") {
      return res.status(403).json({
        message: "Access denied. Admin permission required."
      });
    }

    next();

  } catch (error) {
    console.error("Admin authorization error:", error);

    res.status(500).json({
      message: "Could not verify admin access."
    });
  }
};

// GET PENDING ORGANISATION APPLICATIONS
router.get(
  "/organisations/pending",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const applications = await User.find({
        verificationStatus: "Pending"
      })
        .select(
          "name email organisation verificationStatus createdAt"
        )
        .sort({ updatedAt: -1 });

      res.json(applications);

    } catch (error) {
      console.error("Applications error:", error);

      res.status(500).json({
        message: "Could not retrieve applications."
      });
    }
  }
);

// GET ALL ORGANISATION APPLICATIONS
router.get(
  "/organisations",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const applications = await User.find({
        verificationStatus: {
          $in: ["Pending", "Verified", "Rejected"]
        }
      })
        .select(
          "name email organisation verificationStatus verificationNote verificationReviewedAt"
        )
        .sort({ updatedAt: -1 });

      res.json(applications);

    } catch (error) {
      console.error("Organisation list error:", error);

      res.status(500).json({
        message: "Could not retrieve organisations."
      });
    }
  }
);

// APPROVE OR REJECT ORGANISATION
router.patch(
  "/organisations/:id/review",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const { decision, note = "" } = req.body;
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          message: "Invalid organisation ID."
        });
      }

      if (!["Verified", "Rejected"].includes(decision)) {
        return res.status(400).json({
          message: "Invalid verification decision."
        });
      }

      if (typeof note !== "string" || note.length > 1000) {
        return res.status(400).json({
          message: "Invalid verification note."
        });
      }

      if (id === String(req.user.id)) {
        return res.status(403).json({
          message: "You cannot review your own application."
        });
      }

      if (decision === "Rejected" && !note.trim()) {
        return res.status(400).json({
          message: "Please provide a reason for rejection."
        });
      }

      const user = await User.findOneAndUpdate(
        {
          _id: id,
          verificationStatus: "Pending"
        },
        {
          $set: {
            verificationStatus: decision,
            verificationNote: note.trim(),
            verificationReviewedAt: new Date()
          }
        },
        {
          new: true,
          runValidators: true
        }
      ).select(
        "name organisation verificationStatus verificationNote verificationReviewedAt"
      );

      if (!user) {
        return res.status(404).json({
          message: "Pending application not found."
        });
      }

      res.json({
        message:
          decision === "Verified"
            ? "Organisation verified successfully!"
            : "Organisation application rejected.",
        organisation: user
      });

    } catch (error) {
      console.error("Verification error:", error);

      res.status(500).json({
        message: "Could not review organisation."
      });
    }
  }
);

module.exports = router;
