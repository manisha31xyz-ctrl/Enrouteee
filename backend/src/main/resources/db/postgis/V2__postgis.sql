CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE rides ADD COLUMN IF NOT EXISTS origin_geog geography(Point, 4326);
ALTER TABLE rides ADD COLUMN IF NOT EXISTS destination_geog geography(Point, 4326);

CREATE INDEX IF NOT EXISTS idx_rides_origin_geog ON rides USING GIST (origin_geog);
CREATE INDEX IF NOT EXISTS idx_rides_destination_geog ON rides USING GIST (destination_geog);

ALTER TABLE location_updates ADD COLUMN IF NOT EXISTS geog geography(Point, 4326);
CREATE INDEX IF NOT EXISTS idx_location_geog ON location_updates USING GIST (geog);
