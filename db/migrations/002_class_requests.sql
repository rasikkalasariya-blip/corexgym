ALTER TABLE class_bookings ADD COLUMN request_id TEXT;
CREATE UNIQUE INDEX class_booking_request ON class_bookings (request_id);

