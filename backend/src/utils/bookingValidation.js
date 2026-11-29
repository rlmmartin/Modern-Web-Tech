// changed by dayun
// Reusable helpers for the Booking controller
// (so create and update don't repeat the same checks)

import mongoose from "mongoose";
import Booking, { BOOKING_STATUSES } from "../models/Booking.js";
import Room from "../models/Room.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REQUIRED_FIELDS = ["roomId", "studentName", "studentEmail", "startTime", "endTime"];

// send the same error shape from every booking route
export const sendError = (res, status, message, errors) => {
  const body = { success: false, message };
  if (errors && errors.length > 0) body.errors = errors;
  return res.status(status).json(body);
};

// turn a Mongoose ValidationError into a list of readable messages
export const getValidationMessages = (err) => {
  return Object.values(err.errors).map((e) =>
    e.name === "CastError" ? `${e.path} has an invalid value` : e.message
  );
};

// true when the request has no JSON body (or an empty {})
export const isEmptyBody = (body) => {
  return !body || typeof body !== "object" || Object.keys(body).length === 0;
};

// check every booking field before we touch the database
// returns { errors: [...], values: { ...clean values } }
export const validateBookingInput = (body) => {
  const errors = [];

  // 1. missing fields
  const missing = REQUIRED_FIELDS.filter(
    (field) => body[field] === undefined || body[field] === null || String(body[field]).trim() === ""
  );
  if (missing.length > 0) {
    errors.push(`Missing required fields: ${missing.join(", ")}`);
  }

  const { roomId, studentName, studentEmail, startTime, endTime } = body;
  const status = body.status === undefined || body.status === "" ? "confirmed" : body.status;

  // 2. data types and formats (only for the fields that were sent)
  if (roomId && !mongoose.isValidObjectId(roomId)) {
    errors.push("Invalid room ID");
  }

  if (studentName !== undefined && studentName !== null && studentName !== "") {
    if (typeof studentName !== "string") {
      errors.push("studentName must be text");
    } else if (studentName.trim().length < 2) {
      errors.push("Student name must be at least 2 characters");
    }
  }

  if (studentEmail !== undefined && studentEmail !== null && studentEmail !== "") {
    if (typeof studentEmail !== "string" || !EMAIL_REGEX.test(studentEmail.trim())) {
      errors.push("Please enter a valid email");
    }
  }

  // 3. dates
  const start = new Date(startTime);
  const end = new Date(endTime);
  const startValid = startTime && !isNaN(start.getTime());
  const endValid = endTime && !isNaN(end.getTime());

  if (startTime && !startValid) errors.push("startTime must be a valid date");
  if (endTime && !endValid) errors.push("endTime must be a valid date");

  if (startValid && endValid && end <= start) {
    errors.push("End time must be after start time");
  }

  // 4. status
  if (!BOOKING_STATUSES.includes(status)) {
    errors.push("Status must be confirmed or cancelled");
  }

  return {
    errors,
    values: {
      roomId,
      studentName: typeof studentName === "string" ? studentName.trim() : studentName,
      studentEmail: typeof studentEmail === "string" ? studentEmail.trim().toLowerCase() : studentEmail,
      startTime: start,
      endTime: end,
      status,
    },
  };
};

// the room has to exist before we can book it
export const roomExists = async (roomId) => {
  const room = await Room.findById(roomId);
  return room !== null;
};

// find a CONFIRMED booking for the same room whose time overlaps
// - adjacent bookings are allowed (10-11 and 11-12 do not overlap)
// - cancelled bookings are ignored
// - excludeId skips the booking we are updating
export const findOverlappingBooking = async ({ roomId, startTime, endTime, excludeId = null }) => {
  const query = {
    roomId,
    status: "confirmed",
    startTime: { $lt: endTime }, // the other booking starts before this one ends
    endTime: { $gt: startTime }, // and ends after this one starts
  };

  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  return Booking.findOne(query);
};

// run all the database checks for a booking that will be saved
// returns { status, message } when something is wrong, or null when it is ok
export const checkRoomAndOverlap = async (values, excludeId = null) => {
  if (!(await roomExists(values.roomId))) {
    return { status: 404, message: "Room not found" };
  }

  // a cancelled booking does not block the room, so no overlap check
  if (values.status === "confirmed") {
    const overlap = await findOverlappingBooking({
      roomId: values.roomId,
      startTime: values.startTime,
      endTime: values.endTime,
      excludeId,
    });

    if (overlap) {
      return { status: 409, message: "This room is already booked for that time" };
    }
  }

  return null;
};
