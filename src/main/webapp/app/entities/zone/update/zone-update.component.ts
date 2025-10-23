import { Component, OnInit, inject, AfterViewInit, OnDestroy } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import * as L from 'leaflet';
import 'leaflet-draw';
import 'leaflet.fullscreen';
import { FeatureCollection, Feature, Polygon, MultiPolygon } from 'geojson';

import SharedModule from 'app/shared/shared.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IZone } from '../zone.model';
import { ZoneService } from '../service/zone.service';
import { ZoneFormGroup, ZoneFormService } from './zone-form.service';

@Component({
  selector: 'jhi-zone-update',
  templateUrl: './zone-update.component.html',
  imports: [SharedModule, FormsModule, ReactiveFormsModule],
})
export class ZoneUpdateComponent implements OnInit, AfterViewInit, OnDestroy {
  isSaving = false;
  zone: IZone | null = null;

  protected zoneService = inject(ZoneService);
  protected zoneFormService = inject(ZoneFormService);
  protected activatedRoute = inject(ActivatedRoute);

  // eslint-disable-next-line @typescript-eslint/member-ordering
  editForm: ZoneFormGroup = this.zoneFormService.createZoneFormGroup();

  // Map properties
  private map?: L.Map;
  private drawnItems?: L.FeatureGroup;
  private drawControl?: any;

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ zone }) => {
      this.zone = zone;
      if (zone) {
        this.updateForm(zone);
        this.initializeMap();
      }
    });
  }

  ngAfterViewInit(): void {
    //     setTimeout(() => this.initializeMap(), 100);
  }
  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
    }
  }
  previousState(): void {
    window.history.back();
  }

  save(): void {
    const currentGeomValue = this.editForm.get('geom')?.value;
    console.warn('currentGeomValue:', JSON.stringify(currentGeomValue));
    if (!this.drawnItems) {
      console.warn('No drawn items, setting geom = null');
      //           this.editForm.get('geom')?.setValue(null);
    } else {
      // Convert drawn items to GeoJSON FeatureCollection
      const geojson = this.drawnItems.toGeoJSON() as GeoJSON.FeatureCollection;
      console.warn('drawnItems GeoJSON:', geojson);

      // Initialize MultiPolygon structure
      const multiPolygon: GeoJSON.MultiPolygon = {
        type: 'MultiPolygon',
        coordinates: [],
      };

      // Process features
      if (geojson?.type === 'FeatureCollection' && geojson.features.length > 0) {
        geojson.features.forEach(feature => {
          const geometry = feature.geometry;
          if (!geometry) return;

          switch (geometry.type) {
            case 'Polygon':
              multiPolygon.coordinates.push(geometry.coordinates);
              break;
            case 'MultiPolygon':
              multiPolygon.coordinates.push(...geometry.coordinates);
              break;
            default:
              console.warn('Skipping non-polygon feature:', geometry.type);
          }
        });

        // Only set value if we have valid polygons
        if (multiPolygon.coordinates.length > 0) {
          this.editForm.get('geom')?.setValue(JSON.stringify(multiPolygon));
          console.warn('Geom set to MultiPolygon:', multiPolygon);
        } else {
          console.warn('No valid polygons found, setting geom = null');
          this.editForm.get('geom')?.setValue(null);
        }
      } else {
        console.warn('No features found, setting geom = null');
        this.editForm.get('geom')?.setValue(null);
      }
    }

    if (this.editForm.valid) {
      this.isSaving = true;
      const zone = this.zoneFormService.getZone(this.editForm);
      if (zone.id !== null) {
        this.subscribeToSaveResponse(this.zoneService.update(zone));
      } else {
        this.editForm.get('geom')?.setValue(currentGeomValue);
        this.subscribeToSaveResponse(this.zoneService.create(zone));
      }
    } else {
      this.editForm.markAllAsTouched();
    }
  }

  protected subscribeToSaveResponse(result: Observable<HttpResponse<IZone>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: () => this.onSaveSuccess(),
      error: () => this.onSaveError(),
    });
  }

  protected onSaveSuccess(): void {
    this.previousState();
  }

  protected onSaveError(): void {
    // Api for inheritance.
  }

  protected onSaveFinalize(): void {
    this.isSaving = false;
  }

  protected updateForm(zone: IZone): void {
    this.zone = zone;
    this.zoneFormService.resetForm(this.editForm, zone);

    // Load existing geometry into map after map is initialized
    const geom = zone.geom;
    if (geom) {
      setTimeout(() => this.loadExistingGeometry(geom), 200);
    }
  }

  /**
   * Initialize Leaflet map with drawing controls
   */
  private initializeMap(): void {
    this.map = L.map('map').setView([23.792159, 90.42055], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(this.map);
    // ✅ Add scale control (bottom left by default)
    L.control
      .scale({
        position: 'bottomleft', // or 'bottomright'
        imperial: false, // show only metric (set to true for both)
        maxWidth: 200, // optional, control bar width
      })
      .addTo(this.map);

    // Create editable feature group
    this.drawnItems = new L.FeatureGroup().addTo(this.map);

    // Initialize drawing controls
    this.drawControl = new (L as any).Control.Draw({
      position: 'topleft',
      draw: {
        polygon: {
          allowIntersection: true,
          showArea: true,
          repeatMode: true, // keep the tool active to draw multiple polygons
          shapeOptions: {
            color: '#3388ff',
          },
          // Leaflet.draw accepts null for unlimited points (TS types don’t)

          ...({ maxPoints: null } as any),
        },
        rectangle: {
          allowIntersection: true,
          showArea: true,
          repeatMode: true,
          shapeOptions: {
            color: '#3388ff',
          },
        },
        circle: {
          allowIntersection: true,
          showArea: true,
          repeatMode: true,
          shapeOptions: {
            color: '#3388ff',
          },
        },
        marker: false,
        polyline: false,
        circlemarker: false,
      },
      edit: {
        featureGroup: this.drawnItems,
        edit: {
          selectedPathOptions: {
            color: '#fe57a1',
          },
        },
      },
    });

    this.map.addControl(this.drawControl);
    // create custom button
    this.addLocateButton();

    // Event listeners
    this.map.on((L as any).Draw.Event.CREATED, (e: any) => {
      const layer = e.layer;
      this.drawnItems!.addLayer(layer);
    });

    console.warn('Map initialized');
  }

  /**
   * Adds a custom "Locate Me" button to the map.
   * Your implementation was good, I've just cleaned it up slightly.
   */
  private addLocateButton(): void {
    if (!this.map) return;

    const LocateControl = L.Control.extend({
      options: {
        position: 'topleft',
        className: 'leaflet-control-locate leaflet-bar',
        html: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/></svg>',
        style:
          'width: 30px; height: 30px; cursor: pointer; background: white; border-radius: 4px; display: flex; align-items: center; justify-content: center;',
        zoomLevel: 16, // 👈 Add a custom zoom level here
      },

      onAdd(map: L.Map) {
        const container = L.DomUtil.create('div', this.options.className);
        container.innerHTML = this.options.html!;
        container.setAttribute('style', this.options.style);

        L.DomEvent.disableClickPropagation(container);
        L.DomEvent.on(container, 'click', () => this._locate(map), this);

        return container;
      },

      _locate(map: L.Map) {
        map.locate({ setView: true, enableHighAccuracy: true, maxZoom: this.options.zoomLevel });
        // Listen for successful location
        map.once('locationfound', (e: L.LocationEvent) => {
          const userLatLng = e.latlng;
          // ✅ Zoom level around 15–16 ≈ 1km scale (depends on latitude)
          map.setView(userLatLng, 15, { animate: true });

          // Optional: add a marker
          L.marker(userLatLng, {
            title: 'You are here',
          })
            .addTo(map)
            .bindPopup('📍 You are here')
            .openPopup();
        });

        // Handle error (e.g., permission denied)
        map.once('locationerror', () => {
          alert('Unable to access your location');
        });
      },
    });

    this.map.addControl(new LocateControl());
  }

  /**
   * Load existing geometry from zone.geom (GeoJSON string)
   */
  private loadExistingGeometry(geomString?: string): void {
    if (!geomString || !this.drawnItems || !this.map) return;

    try {
      const geojson = JSON.parse(geomString);
      L.geoJSON(geojson, {
        style: { color: '#3388ff', weight: 4, opacity: 0.65 },
      }).addTo(this.drawnItems);

      this.map.fitBounds(this.drawnItems.getBounds());
    } catch (error) {
      console.error('Failed to load existing geometry:', error);
    }
  }

  /**
   * Validate geometry (required for form submission)
   */
  private validateGeometry(): boolean {
    if (!this.drawnItems || this.drawnItems.getLayers().length === 0) {
      this.editForm.get('geom')?.setErrors({ required: true });
      return false;
    }
    this.editForm.get('geom')?.setErrors(null);
    return true;
  }
}
