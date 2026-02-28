-- Add columns for precise coordinates and deliverer location tracking
ALTER TABLE IF EXISTS rides
  ADD COLUMN IF NOT EXISTS origin_lat double precision,
  ADD COLUMN IF NOT EXISTS origin_lng double precision,
  ADD COLUMN IF NOT EXISTS dest_lat double precision,
  ADD COLUMN IF NOT EXISTS dest_lng double precision,
  ADD COLUMN IF NOT EXISTS deliverer_locations jsonb DEFAULT '[]'::jsonb;

-- Optional: index on status for faster queries
CREATE INDEX IF NOT EXISTS idx_rides_status ON rides (status);

-- Optional: GIN index for deliverer_locations if you plan to query inside JSONB
CREATE INDEX IF NOT EXISTS idx_rides_deliverer_locations ON rides USING GIN (deliverer_locations);

-- Note: run in Supabase SQL editor or via psql. Adjust permissions as needed.
