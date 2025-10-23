package com.mycompany.myapp.service.mapper;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.myapp.domain.Zone;
import com.mycompany.myapp.service.dto.ZoneDTO;
import org.locationtech.jts.geom.Geometry;
import org.locationtech.jts.io.geojson.GeoJsonReader;
import org.locationtech.jts.io.geojson.GeoJsonWriter;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link Zone} and its DTO {@link ZoneDTO}.
 *
 *
 */

@Mapper(componentModel = "spring")
public interface ZoneMapper extends EntityMapper<ZoneDTO, Zone> {
    ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    ThreadLocal<GeoJsonReader> GEO_JSON_READER = ThreadLocal.withInitial(() -> new GeoJsonReader());
    ThreadLocal<GeoJsonWriter> GEO_JSON_WRITER = ThreadLocal.withInitial(() -> new GeoJsonWriter());

    @Mapping(target = "geom", source = "geom", qualifiedByName = "geometryToGeoJson")
    ZoneDTO toDto(Zone zone);

    @Mapping(target = "geom", source = "geom", qualifiedByName = "geoJsonToGeometry")
    Zone toEntity(ZoneDTO zoneDTO);

    /**
     * Convert JTS Geometry → GeoJSON string
     */
    @Named("geometryToGeoJson")
    default String geometryToGeoJson(Geometry geometry) {
        if (geometry == null) return null;
        try {
            return GEO_JSON_WRITER.get().write(geometry);
        } catch (Exception e) {
            throw new RuntimeException("Failed to serialize Geometry to GeoJSON", e);
        }
    }

    /**
     * Convert GeoJSON string → JTS Geometry
     */
    @Named("geoJsonToGeometry")
    default Geometry geoJsonToGeometry(String geoJson) {
        if (geoJson == null || geoJson.trim().isEmpty()) return null;
        try {
            return GEO_JSON_READER.get().read(geoJson);
        } catch (Exception e) {
            throw new RuntimeException("Invalid GeoJSON string: " + geoJson, e);
        }
    }

    // 🔥 CRITICAL: Add this method with explicit mapping
    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    @Mapping(target = "geom", source = "geom", qualifiedByName = "geoJsonToGeometry")
    void partialUpdate(@MappingTarget Zone zone, ZoneDTO zoneDTO);
}
