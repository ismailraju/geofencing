CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

CREATE TABLE  zone  (
                       id SERIAL PRIMARY KEY,
                       name VARCHAR(100),
                       description TEXT,
                       geom GEOMETRY(POLYGON, 4326) , -- geometry type polygon, in WGS84 lat/lon
                       properties TEXT
);
ALTER TABLE zone
  ALTER COLUMN geom TYPE geometry(Polygon,4326)
  USING ST_GeomFromText(geom,4326);
-- Zone around London
INSERT INTO  zone  (name, description, geom)
VALUES (
           'London Zone', 'Central London area',
           ST_GeomFromText('POLYGON((
       -0.15 51.52,
       -0.15 51.50,
       -0.10 51.50,
       -0.10 51.52,
       -0.15 51.52
  ))', 4326)
       );

-- Zone around Paris
INSERT INTO  zone  (name, description, geom)
VALUES (
           'Paris Zone', 'Downtown Paris',
           ST_GeomFromText('POLYGON((
       2.33 48.87,
       2.33 48.85,
       2.37 48.85,
       2.37 48.87,
       2.33 48.87
  ))', 4326)
       );

-- Zone around New York
INSERT INTO  zone  (name, description, geom)
VALUES (
           'NYC Zone', 'Manhattan test area',
           ST_GeomFromText('POLYGON((
       -74.01 40.72,
       -74.01 40.70,
       -73.97 40.70,
       -73.97 40.72,
       -74.01 40.72
  ))', 4326)
       );
INSERT INTO zone (name, description, geom)
VALUES ('Matikata Zone', 'Matikata test area',
        ST_GeomFromText('POLYGON((
              90.391138 23.821454  ,
              90.392083 23.821076,
              90.390709 23.820674,
              90.391138 23.821454
  ))', 4326));


SELECT id, name, ST_AsText(geom) FROM  zone ;

SELECT name
FROM  zone
WHERE ST_Contains(
              geom,
              ST_SetSRID(ST_Point(2.35, 48.86), 4326)
          );

SELECT name
FROM  zone
WHERE ST_Contains(
              geom,
              ST_SetSRID(ST_Point(-0.12, 51.51), 4326)
          );

SELECT name
FROM  zone
WHERE ST_Contains( geom,  ST_SetSRID(ST_Point(10.0, 10.0), 4326)
          );
