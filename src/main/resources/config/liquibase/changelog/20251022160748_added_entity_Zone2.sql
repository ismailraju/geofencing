-- Enable PostGIS extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- Table definition
CREATE TABLE zone (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255),
    description TEXT,
    geom GEOMETRY(MULTIPOLYGON, 4326)  ,  -- Supports mixed geometry types
    properties TEXT
);

-- Spatial index for performance
CREATE INDEX idx_zone_geom ON zone USING GIST (geom);

-- ===============================
-- Insert Multi-geometry test area
-- ===============================
INSERT INTO zone (name, description, geom)
VALUES (
  'Multi Geometry Zone',
  'Polygon and Point together',
  ST_Collect(ARRAY[
    ST_GeomFromText('POLYGON((90.391138 23.821454, 90.392083 23.821076, 90.390709 23.820674, 90.391138 23.821454))', 4326),
    ST_GeomFromText('POLYGON((90.389803 23.821351, 90.390232 23.821258, 90.389921 23.820821, 90.389803 23.821351))', 4326)
  ])
);

-- ===============================
-- London Zone
-- ===============================
INSERT INTO zone (name, description, geom)
VALUES (
  'London Zone', 'Central London area',
  ST_Collect(ARRAY[
    ST_GeomFromText('POLYGON((-0.15 51.52, -0.15 51.50, -0.10 51.50, -0.10 51.52, -0.15 51.52))', 4326)
  ])
);

-- ===============================
-- Paris Zone
-- ===============================
INSERT INTO zone (name, description, geom)
VALUES (
  'Paris Zone', 'Downtown Paris',
  ST_Collect(ARRAY[
    ST_GeomFromText('POLYGON((2.33 48.87, 2.33 48.85, 2.37 48.85, 2.37 48.87, 2.33 48.87))', 4326)
  ])
);

-- ===============================
-- New York Zone
-- ===============================
INSERT INTO zone (name, description, geom)
VALUES (
  'NYC Zone', 'Manhattan test area',
  ST_Collect(ARRAY[
    ST_GeomFromText('POLYGON((-74.01 40.72, -74.01 40.70, -73.97 40.70, -73.97 40.72, -74.01 40.72))', 4326)
  ])
);

-- ===============================
-- Matikata Zone (Dhaka)
-- ===============================
INSERT INTO zone (name, description, geom)
VALUES (
  'Matikata Zone', 'Matikata test area',
  ST_Collect(ARRAY[
    ST_GeomFromText('POLYGON((90.391138 23.821454, 90.392083 23.821076, 90.390709 23.820674, 90.391138 23.821454))', 4326)
  ])
);

-- ===============================
-- Query: Find which zone a point is in
-- ===============================
SELECT id, name
FROM zone
WHERE ST_Intersects(
  geom,
  ST_SetSRID(ST_Point(90.3909, 23.8210), 4326)
);

-- ===============================
-- Query: Inspect all geometries
-- ===============================
SELECT id, name, ST_AsText(geom) AS wkt, ST_GeometryType(geom)
FROM zone;
