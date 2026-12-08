// Test for the Booking API (Phase 2 - Task 2)
// Run with the server ON:  node scripts/testBookings.js
// Needs at least one room -> run scripts/testRooms.js first if the rooms collection is empty
// Every booking this script creates is deleted at the end

const BASE_URL = "http://localhost:9000/api";

let passed = 0;
let failed = 0;
const createdIds = [];

// send a request and check the status code
const send = async (label, method, url, body, expected, rawBody) => {
  const options = { method, headers: { "Content-Type": "application/json" } };
  if (rawBody !== undefined) options.body = rawBody;
  else if (body !== undefined) options.body = JSON.stringify(body);

  const res = await fetch(url, options);
  const data = await res.json();

  const ok = expected === undefined || res.status === expected;
  if (ok) passed++;
  else failed++;

  console.log(`${ok ? "PASS" : "FAIL"}  ${label} -> ${res.status}${expected ? ` (expected ${expected})` : ""}`);
  console.log(`      ${data.message}`);

  if (method === "POST" && res.status === 201 && data.data?._id) {
    createdIds.push(data.data._id);
  }
  return data;
};

// a random future day so the test can run many times without clashing
const dayOffset = 400 + Math.floor(Math.random() * 600);
const day = new Date(Date.now() + dayOffset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const at = (time) => `${day}T${time}`;

const run = async () => {
  const rooms = await send("GET rooms", "GET", `${BASE_URL}/rooms`);
  if (!rooms.data || rooms.data.length === 0) {
    console.log("No rooms found. Run scripts/testRooms.js first.");
    return;
  }
  const room = rooms.data[0];
  console.log(`using room: ${room.name} | test day: ${day}\n`);

  const booking = {
    roomId: room._id,
    studentName: "Dayun Yu",
    studentEmail: "dayun@example.com",
    startTime: at("10:00"),
    endTime: at("11:00"),
  };

  console.log("--- CRUD ---");
  const created = await send("POST create booking", "POST", `${BASE_URL}/bookings`, booking, 201);
  const id = created.data?._id;
  console.log("      room populated:", created.data?.roomId?.name);

  await send("GET all bookings", "GET", `${BASE_URL}/bookings`, undefined, 200);
  await send("GET one booking", "GET", `${BASE_URL}/bookings/${id}`, undefined, 200);
  await send("PUT move to 13:00-14:00", "PUT", `${BASE_URL}/bookings/${id}`, {
    ...booking,
    startTime: at("13:00"),
    endTime: at("14:00"),
  }, 200);

  console.log("\n--- Invalid IDs ---");
  await send("GET invalid booking id", "GET", `${BASE_URL}/bookings/123`, undefined, 400);
  await send("PUT invalid booking id", "PUT", `${BASE_URL}/bookings/123`, booking, 400);
  await send("DELETE invalid booking id", "DELETE", `${BASE_URL}/bookings/123`, undefined, 400);
  await send("GET booking not found", "GET", `${BASE_URL}/bookings/507f1f77bcf86cd799439011`, undefined, 404);
  await send("PUT booking not found", "PUT", `${BASE_URL}/bookings/507f1f77bcf86cd799439011`, booking, 404);

  console.log("\n--- Invalid room references ---");
  await send("POST invalid room id", "POST", `${BASE_URL}/bookings`, { ...booking, roomId: "abc" }, 400);
  await send("POST room not found", "POST", `${BASE_URL}/bookings`, {
    ...booking,
    roomId: "507f1f77bcf86cd799439011",
  }, 404);

  console.log("\n--- Missing fields / bodies ---");
  await send("POST missing fields", "POST", `${BASE_URL}/bookings`, { roomId: room._id }, 400);
  await send("POST empty body", "POST", `${BASE_URL}/bookings`, {}, 400);
  await send("POST malformed JSON", "POST", `${BASE_URL}/bookings`, undefined, 400, "{ bad json");

  console.log("\n--- Invalid email / times / status ---");
  await send("POST invalid email", "POST", `${BASE_URL}/bookings`, { ...booking, studentEmail: "dayun@" }, 400);
  await send("POST invalid date", "POST", `${BASE_URL}/bookings`, { ...booking, startTime: "not-a-date" }, 400);
  await send("POST end before start", "POST", `${BASE_URL}/bookings`, {
    ...booking,
    startTime: at("12:00"),
    endTime: at("11:00"),
  }, 400);
  await send("POST end equal to start", "POST", `${BASE_URL}/bookings`, {
    ...booking,
    startTime: at("12:00"),
    endTime: at("12:00"),
  }, 400);
  await send("POST start in the past", "POST", `${BASE_URL}/bookings`, {
    ...booking,
    startTime: "2020-01-01T10:00",
    endTime: "2020-01-01T11:00",
  }, 400);
  await send("POST invalid status", "POST", `${BASE_URL}/bookings`, { ...booking, status: "pending" }, 400);

  console.log("\n--- Overlapping bookings (booking A is 13:00-14:00) ---");
  await send("POST overlap 13:30-14:30", "POST", `${BASE_URL}/bookings`, {
    ...booking,
    studentName: "Someone Else",
    startTime: at("13:30"),
    endTime: at("14:30"),
  }, 409);
  await send("POST inside 13:15-13:45", "POST", `${BASE_URL}/bookings`, {
    ...booking,
    startTime: at("13:15"),
    endTime: at("13:45"),
  }, 409);
  await send("POST adjacent 14:00-15:00 (allowed)", "POST", `${BASE_URL}/bookings`, {
    ...booking,
    studentName: "Next Student",
    startTime: at("14:00"),
    endTime: at("15:00"),
  }, 201);
  await send("PUT same time again (ignores itself)", "PUT", `${BASE_URL}/bookings/${id}`, {
    ...booking,
    startTime: at("13:00"),
    endTime: at("14:00"),
  }, 200);
  await send("PUT move A onto 14:30 (overlap)", "PUT", `${BASE_URL}/bookings/${id}`, {
    ...booking,
    startTime: at("14:30"),
    endTime: at("15:30"),
  }, 409);

  console.log("\n--- Cancelled bookings ---");
  await send("PUT cancel booking A", "PUT", `${BASE_URL}/bookings/${id}`, {
    ...booking,
    startTime: at("13:00"),
    endTime: at("14:00"),
    status: "cancelled",
  }, 200);
  await send("POST same time as cancelled A (allowed)", "POST", `${BASE_URL}/bookings`, {
    ...booking,
    studentName: "New Student",
    startTime: at("13:00"),
    endTime: at("14:00"),
  }, 201);
  await send("PUT re-confirm A (now overlaps)", "PUT", `${BASE_URL}/bookings/${id}`, {
    ...booking,
    startTime: at("13:00"),
    endTime: at("14:00"),
    status: "confirmed",
  }, 409);

  console.log("\n--- Filtering ---");
  const byRoom = await send("GET by roomId", "GET", `${BASE_URL}/bookings?roomId=${room._id}`, undefined, 200);
  console.log("      count:", byRoom.count);
  const byEmail = await send("GET by studentEmail", "GET", `${BASE_URL}/bookings?studentEmail=DAYUN@example.com`, undefined, 200);
  console.log("      count:", byEmail.count);
  const cancelled = await send("GET status=cancelled", "GET", `${BASE_URL}/bookings?status=cancelled`, undefined, 200);
  console.log("      all cancelled:", cancelled.data?.every((b) => b.status === "cancelled"));
  await send("GET invalid status filter", "GET", `${BASE_URL}/bookings?status=pending`, undefined, 400);
  await send("GET studentEmail sent twice", "GET", `${BASE_URL}/bookings?studentEmail=a@b.com&studentEmail=c@d.com`, undefined, 400);
  await send("GET invalid roomId filter", "GET", `${BASE_URL}/bookings?roomId=abc`, undefined, 400);

  console.log("\n--- Room with bookings cannot be deleted (Task 1 rule) ---");
  await send("DELETE room that has bookings", "DELETE", `${BASE_URL}/rooms/${room._id}`, undefined, 409);

  console.log("\n--- Delete + clean up ---");
  for (const bookingId of createdIds) {
    await send("DELETE test booking", "DELETE", `${BASE_URL}/bookings/${bookingId}`, undefined, 200);
  }
  await send("GET deleted booking", "GET", `${BASE_URL}/bookings/${id}`, undefined, 404);
  await send("DELETE already deleted", "DELETE", `${BASE_URL}/bookings/${id}`, undefined, 404);

  console.log(`\nDone: ${passed} passed, ${failed} failed`);
};

run().catch((err) => console.error("Test failed:", err.message));
