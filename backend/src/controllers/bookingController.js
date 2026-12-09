import mongoose from "mongoose";
import Booking, { BOOKING_STATUSES } from "../models/Booking.js";
import {
  sendError,
  getValidationMessages,
  isEmptyBody,
  validateBookingInput,
  checkRoomAndOverlap,
} from "../utils/bookingValidation.js";

// room info the frontend needs when it shows a booking
const ROOM_FIELDS = "name location capacity";

// GET all bookings
// Optional filters: /api/bookings?roomId=...&studentEmail=...&status=confirmed
export const getBookings = async (req, res, next) => {
  try {
    const filter = {};
    const { roomId, studentEmail, status } = req.query;

    if (roomId) {
      if (!mongoose.isValidObjectId(roomId)) {
        return sendError(res, 400, "Invalid room ID");
      }
      filter.roomId = roomId;
    }

    if (studentEmail) {
      // changed by dayun - ?studentEmail=a&studentEmail=b comes in as an array
      if (typeof studentEmail !== "string") {
        return sendError(res, 400, "studentEmail must be a single value");
      }
      filter.studentEmail = studentEmail.trim().toLowerCase();
    }

    // changed by dayun - filter by status
    if (status) {
      if (!BOOKING_STATUSES.includes(status)) {
        return sendError(res, 400, "Status must be confirmed or cancelled");
      }
      filter.status = status;
    }

    // populate -> replace roomId with the room's name, location and capacity
    const bookings = await Booking.find(filter)
      .populate("roomId", ROOM_FIELDS)
      .sort({ startTime: 1 });

    return res.status(200).json({
      success: true,
      message: bookings.length > 0 ? "Bookings retrieved successfully" : "No bookings were found",
      count: bookings.length,
      data: bookings,
    });
  } catch (err) {
    next(err);
  }
};

// GET one booking by ID
export const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, "Invalid booking ID");
    }

    const booking = await Booking.findById(id).populate("roomId", ROOM_FIELDS);

    if (!booking) {
      return sendError(res, 404, "Booking not found");
    }

    return res.status(200).json({
      success: true,
      message: "Booking retrieved successfully",
      data: booking,
    });
  } catch (err) {
    next(err);
  }
};

// POST create a new booking
export const createBooking = async (req, res, next) => {
  try {
    // changed by dayun - empty body check + all field checks in one helper
    if (isEmptyBody(req.body)) {
      return sendError(res, 400, "Request body is empty");
    }

    const { errors, values } = validateBookingInput(req.body);
    if (errors.length > 0) {
      return sendError(res, 400, errors.join(", "), errors);
    }

    // changed by dayun - a new booking can't start in the past
    // (only checked on create, so old bookings can still be edited or cancelled)
    if (values.startTime < new Date()) {
      return sendError(res, 400, "Start time must be in the future");
    }

    // room must exist + no overlapping confirmed booking
    const problem = await checkRoomAndOverlap(values);
    if (problem) {
      return sendError(res, problem.status, problem.message);
    }

    const booking = new Booking(values);
    const savedBooking = await booking.save();
    await savedBooking.populate("roomId", ROOM_FIELDS);

    return res.status(201).json({
      success: true,
      message: "Booking created successfully",
      data: savedBooking,
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      const errors = getValidationMessages(err);
      return sendError(res, 400, errors.join(", "), errors);
    }
    next(err);
  }
};

// PUT update a booking (also used to cancel: status = "cancelled")
export const updateBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, "Invalid booking ID");
    }

    if (isEmptyBody(req.body)) {
      return sendError(res, 400, "Request body is empty");
    }

    const { errors, values } = validateBookingInput(req.body);
    if (errors.length > 0) {
      return sendError(res, 400, errors.join(", "), errors);
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return sendError(res, 404, "Booking not found");
    }

    // changed by dayun
    // room must exist, and skip THIS booking when checking for overlaps
    // (cancelled bookings are not checked for overlaps)
    const problem = await checkRoomAndOverlap(values, id);
    if (problem) {
      return sendError(res, problem.status, problem.message);
    }

    // save() runs every schema validator (including endTime > startTime)
    booking.set(values);
    const updatedBooking = await booking.save();
    await updatedBooking.populate("roomId", ROOM_FIELDS);

    return res.status(200).json({
      success: true,
      message:
        values.status === "cancelled" ? "Booking cancelled successfully" : "Booking updated successfully",
      data: updatedBooking,
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      const errors = getValidationMessages(err);
      return sendError(res, 400, errors.join(", "), errors);
    }
    next(err);
  }
};

// DELETE a booking
export const deleteBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, "Invalid booking ID");
    }

    const deletedBooking = await Booking.findByIdAndDelete(id);

    if (!deletedBooking) {
      return sendError(res, 404, "Booking not found");
    }

    return res.status(200).json({
      success: true,
      message: "Booking deleted successfully",
      data: deletedBooking,
    });
  } catch (err) {
    next(err);
  }
};
