package com.mycompany.myapp.domain;

import java.util.Random;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

public class ZoneTestSamples {

    private static final Random random = new Random();
    private static final AtomicLong longCount = new AtomicLong(random.nextInt() + (2 * Integer.MAX_VALUE));

    public static Zone getZoneSample1() {
        return new Zone().id(1L).name("name1").description("description1").properties("properties1");
    }

    public static Zone getZoneSample2() {
        return new Zone().id(2L).name("name2").description("description2").properties("properties2");
    }

    public static Zone getZoneRandomSampleGenerator() {
        return new Zone()
            .id(longCount.incrementAndGet())
            .name(UUID.randomUUID().toString())
            .description(UUID.randomUUID().toString())
            //            .geom(UUID.randomUUID().toString())
            .properties(UUID.randomUUID().toString());
    }
}
