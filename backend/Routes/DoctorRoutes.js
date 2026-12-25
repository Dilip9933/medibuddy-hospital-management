const express = require("express");
const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const Patient = require("../models/patient");
const MedicalRecord = require("../models/MedicalRecord");
const Appointment = require("../models/Appointment");
const doctorProtect = require("../middleware/doctorAuthMiddleware");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const doctors = await Doctor.find().sort({ name: 1 });
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch doctors" });
  }
});

router.get("/search", async (req, res) => {
  const bodyPart = req.query.bodyPart?.trim();

  if (!bodyPart) {
    return res.status(400).json({ message: "bodyPart is required" });
  }

  try {
    const doctors = await Doctor.find({ bodyPart }).sort({ name: 1 });
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: "Failed to search doctors" });
  }
});

router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid doctor id" });
  }

  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    res.json(doctor);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch doctor" });
  }
});

/* ================================
   PATIENT DETAILS (doctor)
================================ */

// Get a single patient's profile details
router.get(
  "/patients/:patientId",
  doctorProtect,
  async (req, res) => {
    try {
      const { patientId } = req.params;

      if (!mongoose.isValidObjectId(patientId)) {
        return res.status(400).json({ message: "Invalid patient ID" });
      }

      const patient = await Patient.findById(patientId).select("-password");

      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }

      return res.json({ patient });
    } catch (error) {
      console.error("Fetch patient details error:", error);
      return res
        .status(500)
        .json({ message: "Failed to fetch patient details" });
    }
  }
);

// Get a patient's medical records
router.get(
  "/patients/:patientId/medical-records",
  doctorProtect,
  async (req, res) => {
    try {
      const { patientId } = req.params;

      if (!mongoose.isValidObjectId(patientId)) {
        return res.status(400).json({ message: "Invalid patient ID" });
      }

      const records = await MedicalRecord.find({ patient: patientId }).sort({
        createdAt: -1,
      });

      return res.json({ records });
    } catch (error) {
      console.error("Fetch patient medical records error:", error);
      return res
        .status(500)
        .json({ message: "Failed to fetch medical records" });
    }
  }
);

// Get a patient's appointment history
router.get(
  "/patients/:patientId/appointments",
  doctorProtect,
  async (req, res) => {
    try {
      const { patientId } = req.params;

      if (!mongoose.isValidObjectId(patientId)) {
        return res.status(400).json({ message: "Invalid patient ID" });
      }

      const appointments = await Appointment.find({ patient: patientId })
        .populate("doctor", "name specialization hospital")
        .sort({ appointmentDate: 1, appointmentTime: 1 });

      return res.json({ appointments });
    } catch (error) {
      console.error("Fetch patient appointment history error:", error);
      return res
        .status(500)
        .json({ message: "Failed to fetch appointment history" });
    }
  }
);

module.exports = router;