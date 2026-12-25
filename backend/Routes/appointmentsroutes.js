const express = require("express");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const protect = require("../middleware/authMiddleware");
const doctorProtect = require("../middleware/doctorAuthMiddleware");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const {
      patient,
      patientName,
      doctor,
      appointmentDate,
      appointmentTime,
      reason,
    } = req.body;

    if (!patientName || !doctor || !appointmentDate || !appointmentTime) {
      return res.status(400).json({
        message: "Patient name, doctor, date and time are required",
      });
    }

    if (!mongoose.isValidObjectId(doctor)) {
      return res.status(400).json({ message: "Invalid doctor ID" });
    }

    if (patient && !mongoose.isValidObjectId(patient)) {
      return res.status(400).json({ message: "Invalid patient ID" });
    }

    const appointment = await Appointment.create({
      patient,
      patientName,
      doctor,
      appointmentDate,
      appointmentTime,
      reason,
    });

    const savedAppointment = await appointment.populate(
      "doctor",
      "name specialization hospital"
    );

    return res.status(201).json({
      message: "Appointment booked successfully",
      appointment: savedAppointment,
    });
  } catch (error) {
    console.error("Appointment booking error:", error);
    return res.status(500).json({ message: "Failed to book appointment" });
  }
});

router.get("/patient/:patientId", protect, async (req, res) => {
  const { patientId } = req.params;

  if (!mongoose.isValidObjectId(patientId)) {
    return res.status(400).json({ message: "Invalid patient ID" });
  }

  if (patientId !== req.patient.patientId) {
    return res.status(403).json({
      message: "Not authorized to view these appointments",
    });
  }

  try {
    const appointments = await Appointment.find({ patient: patientId })
      .populate("doctor", "name specialization qualification experience hospital")
      .sort({ appointmentDate: 1, appointmentTime: 1 });

    return res.json(appointments);
  } catch (error) {
    console.error("Fetch patient appointments error:", error);
    return res.status(500).json({
      message: "Failed to fetch patient appointments",
    });
  }
});

/* ================================
   CANCEL APPOINTMENT
================================ */

router.patch("/:appointmentId/cancel", protect, async (req, res) => {
  try {
    const { appointmentId } = req.params;

    if (!mongoose.isValidObjectId(appointmentId)) {
      return res.status(400).json({
        message: "Invalid appointment ID",
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found",
      });
    }

    // Make sure this appointment belongs to the logged-in patient
    if (
      !appointment.patient ||
      appointment.patient.toString() !== req.patient.patientId
    ) {
      return res.status(403).json({
        message: "Not authorized to cancel this appointment",
      });
    }

    // Don't allow cancelling an already cancelled appointment
    if (appointment.status === "Cancelled") {
      return res.status(400).json({
        message: "Appointment is already cancelled",
      });
    }

    appointment.status = "Cancelled";
    await appointment.save();

    const updatedAppointment = await appointment.populate(
      "doctor",
      "name specialization qualification experience hospital"
    );

    return res.json({
      message: "Appointment cancelled successfully",
      appointment: updatedAppointment,
    });
  } catch (error) {
    console.error("Cancel appointment error:", error);

    return res.status(500).json({
      message: "Failed to cancel appointment",
    });
  }
});

/* ================================
   APPROVE / REJECT APPOINTMENT (doctor)
================================ */

router.patch(
  "/:appointmentId/approve",
  doctorProtect,
  async (req, res) => {
    try {
      const { appointmentId } = req.params;

      if (!mongoose.isValidObjectId(appointmentId)) {
        return res.status(400).json({ message: "Invalid appointment ID" });
      }

      const appointment = await Appointment.findById(appointmentId);

      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      // Make sure this appointment belongs to the logged-in doctor
      if (appointment.doctor.toString() !== req.doctor.doctorId) {
        return res.status(403).json({
          message: "Not authorized to approve this appointment",
        });
      }

      if (appointment.status !== "Booked") {
        return res.status(400).json({
          message: `Appointment is already ${appointment.status.toLowerCase()}`,
        });
      }

      appointment.status = "Approved";
      await appointment.save();

      const updatedAppointment = await appointment.populate(
        "doctor",
        "name specialization hospital"
      );
      await updatedAppointment.populate("patient", "fullName email phone");

      return res.json({
        message: "Appointment approved successfully",
        appointment: updatedAppointment,
      });
    } catch (error) {
      console.error("Approve appointment error:", error);
      return res.status(500).json({ message: "Failed to approve appointment" });
    }
  }
);

router.patch(
  "/:appointmentId/reject",
  doctorProtect,
  async (req, res) => {
    try {
      const { appointmentId } = req.params;

      if (!mongoose.isValidObjectId(appointmentId)) {
        return res.status(400).json({ message: "Invalid appointment ID" });
      }

      const appointment = await Appointment.findById(appointmentId);

      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      // Make sure this appointment belongs to the logged-in doctor
      if (appointment.doctor.toString() !== req.doctor.doctorId) {
        return res.status(403).json({
          message: "Not authorized to reject this appointment",
        });
      }

      if (appointment.status !== "Booked") {
        return res.status(400).json({
          message: `Appointment is already ${appointment.status.toLowerCase()}`,
        });
      }

      appointment.status = "Rejected";
      await appointment.save();

      const updatedAppointment = await appointment.populate(
        "doctor",
        "name specialization hospital"
      );
      await updatedAppointment.populate("patient", "fullName email phone");

      return res.json({
        message: "Appointment rejected successfully",
        appointment: updatedAppointment,
      });
    } catch (error) {
      console.error("Reject appointment error:", error);
      return res.status(500).json({ message: "Failed to reject appointment" });
    }
  }
);

// Get appointments for a specific doctor
router.get("/doctor/:doctorId", doctorProtect, async (req, res) => {
  try {
    const { doctorId } = req.params;

    if (!mongoose.isValidObjectId(doctorId)) {
      return res.status(400).json({ message: "Invalid doctor ID" });
    }

    if (doctorId !== req.doctor.doctorId) {
      return res.status(403).json({
        message: "Not authorized to view these appointments",
      });
    }

    const appointments = await Appointment.find({ doctor: doctorId })
      .populate("doctor", "name specialization hospital")
      .populate("patient", "fullName email phone")
      .sort({ appointmentDate: 1, appointmentTime: 1 });

    return res.json(appointments);
  } catch (error) {
    console.error("Fetch doctor appointments error:", error);
    return res.status(500).json({ message: "Failed to fetch doctor appointments" });
  }
});

router.get("/", async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate("doctor", "name specialization hospital")
      .populate("patient", "fullName email")
      .sort({ appointmentDate: 1, appointmentTime: 1 });

    return res.json(appointments);
  } catch (error) {
    console.error("Fetch appointments error:", error);
    return res.status(500).json({ message: "Failed to fetch appointments" });
  }
});

module.exports = router;
