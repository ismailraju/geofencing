package com.mycompany.myapp.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.IntegrationTest;
import com.mycompany.myapp.domain.Zone;
import com.mycompany.myapp.repository.ZoneRepository;
import com.mycompany.myapp.service.dto.ZoneDTO;
import com.mycompany.myapp.service.mapper.ZoneMapper;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;

/**
 * Integration tests for {@link ZoneService}.
 */
@IntegrationTest
@Transactional
class ZoneServiceIT {

    @Autowired
    private ZoneRepository zoneRepository;

    @Autowired
    private ZoneMapper zoneMapper;

    @Autowired
    private ZoneService zoneService;

    private Zone zone;

    @BeforeEach
    public void init() {
        zone = new Zone();
        zone.setName("AAAAAAAAAA");
    }

    @Test
    @Transactional
    void testSave() {
        ZoneDTO zoneDTO = zoneMapper.toDto(zone);
        ZoneDTO savedZoneDTO = zoneService.save(zoneDTO);
        assertThat(savedZoneDTO).isNotNull();
        assertThat(savedZoneDTO.getId()).isNotNull();
    }

    @Test
    @Transactional
    void testUpdate() {
        zoneRepository.saveAndFlush(zone);
        ZoneDTO zoneDTO = zoneMapper.toDto(zone);
        zoneDTO.setName("BBBBBBBBBB");
        ZoneDTO updatedZoneDTO = zoneService.update(zoneDTO);
        assertThat(updatedZoneDTO).isNotNull();
        assertThat(updatedZoneDTO.getId()).isEqualTo(zoneDTO.getId());
        assertThat(updatedZoneDTO.getName()).isEqualTo("BBBBBBBBBB");
    }

    @Test
    @Transactional
    void testPartialUpdate() {
        zoneRepository.saveAndFlush(zone);
        ZoneDTO zoneDTO = zoneMapper.toDto(zone);
        zoneDTO.setName("CCCCCCCCCC");
        Optional<ZoneDTO> updatedZoneDTO = zoneService.partialUpdate(zoneDTO);
        assertThat(updatedZoneDTO).isPresent();
        assertThat(updatedZoneDTO.get().getId()).isEqualTo(zoneDTO.getId());
        assertThat(updatedZoneDTO.get().getName()).isEqualTo("CCCCCCCCCC");
    }

    @Test
    @Transactional
    void testFindAll() {
        zoneRepository.saveAndFlush(zone);
        Page<ZoneDTO> zones = zoneService.findAll(Pageable.unpaged());
        assertThat(zones).isNotEmpty();
        assertThat(zones.getContent()).hasSize(1);
        assertThat(zones.getContent().get(0).getName()).isEqualTo("AAAAAAAAAA");
    }

    @Test
    @Transactional
    void testFindOne() {
        zoneRepository.saveAndFlush(zone);
        Optional<ZoneDTO> foundZone = zoneService.findOne(zone.getId());
        assertThat(foundZone).isPresent();
        assertThat(foundZone.get().getName()).isEqualTo("AAAAAAAAAA");
    }

    @Test
    @Transactional
    void testDelete() {
        zoneRepository.saveAndFlush(zone);
        long countBeforeDelete = zoneRepository.count();
        zoneService.delete(zone.getId());
        long countAfterDelete = zoneRepository.count();
        assertThat(countAfterDelete).isEqualTo(countBeforeDelete - 1);
    }

    @Test
    @Transactional
    void testFindZonesContainingPoint() {
        Zone zone = new Zone();
        zone.setName("Test Zone");
        org.locationtech.jts.geom.GeometryFactory gf = new org.locationtech.jts.geom.GeometryFactory();
        org.locationtech.jts.geom.Coordinate[] coordinates = new org.locationtech.jts.geom.Coordinate[5];
        coordinates[0] = new org.locationtech.jts.geom.Coordinate(0, 0);
        coordinates[1] = new org.locationtech.jts.geom.Coordinate(0, 10);
        coordinates[2] = new org.locationtech.jts.geom.Coordinate(10, 10);
        coordinates[3] = new org.locationtech.jts.geom.Coordinate(10, 0);
        coordinates[4] = new org.locationtech.jts.geom.Coordinate(0, 0);
        org.locationtech.jts.geom.Polygon polygon = gf.createPolygon(gf.createLinearRing(coordinates), null);
        zone.setGeom(polygon);

        zoneRepository.saveAndFlush(zone);

        List<ZoneDTO> zones = zoneService.findZonesContainingPoint(5, 5);

        assertThat(zones).hasSize(1);
        assertThat(zones.get(0).getName()).isEqualTo("Test Zone");

        zones = zoneService.findZonesContainingPoint(15, 15);
        assertThat(zones).isEmpty();
    }
}
