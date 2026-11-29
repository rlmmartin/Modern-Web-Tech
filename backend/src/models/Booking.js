import mongoose from "mongoose";

// changed by dayun
// allowed values for status (also used by the controller and the filters)
export const BOOKING_STATUSES = ["confirmed", "cancelled"];

// Booking schema - one booking is for one room
const bookingSchema = new mongoose.Schema(
  {
    // Which room is booked (links to the Room collection)
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: [true, "roomId is required"],
    },

    // Who booked it
    // changed by dayun - added length limits
    studentName: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
      minlength: [2, "Student name must be at least 2 characters"],
      maxlength: [100, "Student name cannot be longer than 100 characters"],
    },

    // changed by dayun - stricter email format
    studentEmail: {
      type: String,
      required: [true, "Student email is required"],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Please enter a valid email"],
    },

    // When the booking starts and ends
    startTime: {
      type: Date,
      required: [true, "Start time is required"],
    },

    // changed by dayun - end time has to be after the start time
    endTime: {
      type: Date,
      required: [true, "End time is required"],
      validate: {
        validator: function (value) {
          // "this" is the booking document (we always save with .save())
          if (!this.startTime) return true;
          return value > this.startTime;
        },
        message: "End time must be after start time",
      },
    },

    // A booking is either confirmed or cancelled
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: "Status must be confirmed or cancelled",
      },
      default: "confirmed",
    },
  },
  // Adds createdAt and updatedAt automatically
  { timestamps: true }
);

// changed by dayun
// makes the overlap check (same room + time range) faster
bookingSchema.index({ roomId: 1, startTime: 1, endTime: 1 });

// Model name "Booking" -> collection "bookings" in MongoDB
const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
