import { Component, OnInit, inject, AfterViewInit, OnDestroy } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import * as L from 'leaflet';
import 'leaflet-draw';
import 'leaflet.fullscreen';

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
    setTimeout(() => this.initializeMap(), 100);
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
    // Extract GeoJSON from map and update form
    if (this.drawnItems && this.editForm.get('geom')) {
      const geojson = this.drawnItems.toGeoJSON();
      this.editForm.get('geom')?.setValue(JSON.stringify(geojson));
    }

    if (this.editForm.valid) {
      this.isSaving = true;
      const zone = this.zoneFormService.getZone(this.editForm);
      if (zone.id !== null) {
        this.subscribeToSaveResponse(this.zoneService.update(zone));
      } else {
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

    // Create editable feature group
    this.drawnItems = new L.FeatureGroup().addTo(this.map);

    // Initialize drawing controls
    this.drawControl = new (L as any).Control.Draw({
      position: 'topleft',
      draw: {
        polygon: {
          allowIntersection: false,
          showArea: true,
          shapeOptions: {
            color: '#3388ff',
          },
        },
        rectangle: {
          shapeOptions: {
            color: '#3388ff',
          },
        },
        circle: {
          shapeOptions: {
            color: '#3388ff',
          },
        },
        marker: true,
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

    // Event listeners
    this.map.on((L as any).Draw.Event.CREATED, (e: any) => {
      const layer = e.layer;
      this.drawnItems!.addLayer(layer);
    });

    console.warn('Map initialized');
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
