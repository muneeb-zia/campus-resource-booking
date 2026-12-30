-- Campus Resource Booking API, Variant 0 (lab equipment / loan). Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(60)  NOT NULL UNIQUE,
  name          VARCHAR(120) NOT NULL,
  password_hash TEXT         NOT NULL,
  role          TEXT         NOT NULL CHECK (role IN ('student', 'staff'))
);

CREATE TABLE IF NOT EXISTS resources (
  id             SERIAL PRIMARY KEY,
  name           VARCHAR(160) NOT NULL UNIQUE,
  description    TEXT         NOT NULL,
  lab_location   VARCHAR(120) NOT NULL,
  total_quantity INT          NOT NULL CHECK (total_quantity >= 0)
);

CREATE TABLE IF NOT EXISTS bookings (
  id          SERIAL PRIMARY KEY,
  resource_id INT         NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  student_id  INT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  units       INT         NOT NULL CHECK (units > 0),
  status      TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Availability is SUM(units) of the active bookings of one resource; "my bookings" filters by student.
CREATE INDEX IF NOT EXISTS idx_bookings_resource_status ON bookings (resource_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_student ON bookings (student_id);
