package com.mycompany.myapp.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.io.Serializable;
import org.locationtech.jts.geom.Geometry;

/**
 * A Zone.
 */
@Entity
@Table(name = "zone")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class Zone implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "sequenceGenerator")
    @SequenceGenerator(name = "sequenceGenerator")
    @Column(name = "id")
    private Long id;

    @Column(name = "name")
    private String name;

    @Column(name = "description")
    private String description;

    //    @NotNull
    ////    @Column(name = "geom", nullable = false)
    //    @Column(name = "geom", nullable = false, columnDefinition = "GEOMETRY")
    //    private String geom;

    @NotNull
    //    @Type(type = "org.hibernate.spatial.JTSGeometryType")
    @Column(name = "geom", nullable = false, columnDefinition = "geometry(Polygon,4326)")
    private Geometry geom; // <-- JTS Geometry

    @Column(name = "properties")
    private String properties;

    // jhipster-needle-entity-add-field - JHipster will add fields here

    public Long getId() {
        return this.id;
    }

    public Zone id(Long id) {
        this.setId(id);
        return this;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return this.name;
    }

    public Zone name(String name) {
        this.setName(name);
        return this;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return this.description;
    }

    public Zone description(String description) {
        this.setDescription(description);
        return this;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    //    public String getGeom() {
    //        return geom;
    //    }
    //
    //    public Zone setGeom(String geom) {
    //        this.geom = geom;
    //        return this;
    //    }

    public Geometry getGeom() {
        return this.geom;
    }

    public Zone geom(Geometry geom) {
        this.setGeom(geom);
        return this;
    }

    public void setGeom(Geometry geom) {
        this.geom = geom;
    }

    public String getProperties() {
        return this.properties;
    }

    public Zone properties(String properties) {
        this.setProperties(properties);
        return this;
    }

    public void setProperties(String properties) {
        this.properties = properties;
    }

    // jhipster-needle-entity-add-getters-setters - JHipster will add getters and setters here

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Zone)) {
            return false;
        }
        return getId() != null && getId().equals(((Zone) o).getId());
    }

    @Override
    public int hashCode() {
        // see https://vladmihalcea.com/how-to-implement-equals-and-hashcode-using-the-jpa-entity-identifier/
        return getClass().hashCode();
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "Zone{" +
            "id=" + getId() +
            ", name='" + getName() + "'" +
            ", description='" + getDescription() + "'" +
            ", geom='" + getGeom() + "'" +
            ", properties='" + getProperties() + "'" +
            "}";
    }
}
