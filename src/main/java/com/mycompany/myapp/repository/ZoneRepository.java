package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.Zone;
import jakarta.transaction.Transactional;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the Zone entity.
 */
@SuppressWarnings("unused")
@Repository
public interface ZoneRepository extends JpaRepository<Zone, Long> {
    @Query(value = "SELECT * FROM zone " + "WHERE ST_Contains(geom, ST_SetSRID(ST_Point(:lon, :lat), 4326))", nativeQuery = true)
    List<Zone> findZonesContainingPoint(@Param("lon") double lon, @Param("lat") double lat);

    // ----- READ -------------------------------------------------
    @Query(
        value = """
        SELECT id,
               name,
               description,
               ST_AsGeoJSON(geom) AS geom,
               properties
        FROM zone
        ORDER BY id
        """,
        nativeQuery = true
    )
    List<Zone> findAllAsDto();

    @Query(
        value = """
        SELECT id,
               name,
               description,
               ST_AsGeoJSON(geom) AS geom,
               properties
        FROM zone
        WHERE id = :id
        """,
        nativeQuery = true
    )
    Optional<Zone> findOneAsDto(@Param("id") Long id);

    // ----- WRITE ------------------------------------------------
    // Save a new zone – we let PostgreSQL convert the GeoJSON string to geometry.
    @Modifying
    @Transactional
    @Query(
        value = """
        INSERT INTO zone (name, description, geom, properties)
        VALUES (:name, :description, ST_GeomFromGeoJSON(:geom), :properties)
        """,
        nativeQuery = true
    )
    void insert(
        @Param("name") String name,
        @Param("description") String description,
        @Param("geom") String geojson,
        @Param("properties") String properties
    );
    //    @Query("SELECT z FROM Zone z WHERE ST_Contains(z.geom, ST_GeomFromText(:point, 4326)) = true")
    //    List<Zone> findZonesContainingPoint(@Param("point") String wktPoint);

    //    @Modifying
    //    @Query(value = "INSERT INTO zone (name, description, geom, properties) " +
    //        "VALUES (:name, :description, ST_GeomFromText(:geom, 4326), :properties)",
    //        nativeQuery = true)
    //    void insertWithGeom(@Param("name") String name,
    //                        @Param("description") String description,
    //                        @Param("geom") String geom,
    //                        @Param("properties") String properties);
}
