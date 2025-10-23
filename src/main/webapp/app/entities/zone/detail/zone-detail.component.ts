import { Component, input, effect, AfterViewInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import * as L from 'leaflet';
import 'leaflet-draw';
import 'leaflet.fullscreen';
import { Feature, Polygon } from 'geojson';
import Notiflix from 'notiflix';

import SharedModule from 'app/shared/shared.module';
import { IZone } from '../zone.model';

interface GeoJSONFeature {
  type: 'Feature';
  geometry: any;
  properties: any;
}

interface GeoJSONFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

@Component({
  selector: 'jhi-zone-detail',
  templateUrl: './zone-detail.component.html',
  imports: [SharedModule, RouterModule],
})
export class ZoneDetailComponent implements AfterViewInit {
  zone = input<IZone | null>(null);
  private map?: L.Map;
  private drawnItems?: L.FeatureGroup;
  private zoneName = '';
  private zoneDescription = '';
  private isLoading = false;

  constructor() {
    console.warn('[ZoneDetailComponent] Constructor initialized.');

    // Reactively handle zone data changes
    effect(() => {
      const zoneRef = this.zone();
      console.warn('[ZoneDetailComponent] zone() updated:', zoneRef);
      this.initializeNotiflix();
      if (zoneRef?.geom) {
        console.warn('[ZoneDetailComponent] geom field detected, initializing map...');
        this.initializeMap(zoneRef.geom);
      } else {
        console.warn('[ZoneDetailComponent] No geom data found for this zone.');
      }
    });
  }
  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.map) {
        //         this.initializeMap();
        this.map.invalidateSize();
        this.setupDrawingTools();
        this.addCustomControls();
        this.loadFromLocalStorage();
      }
      // After map is ready, the effect will trigger and populate it.
    }, 100);
  }
  previousState(): void {
    console.warn('[ZoneDetailComponent] previousState() called.');
    window.history.back();
  }

  /**
   * Export GeoJSON to file
   */
  exportGeoJSON(): void {
    if (!this.drawnItems) return;

    const data = this.drawnItems.toGeoJSON() as GeoJSONFeatureCollection;

    if (data.features.length === 0) {
      Notiflix.Notify.failure('No features to export');
      return;
    }

    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zone-${Date.now()}.geojson`;
    link.click();
    URL.revokeObjectURL(url);

    Notiflix.Notify.success('GeoJSON exported');
  }

  /**
   * Save to LocalStorage
   */
  saveToLocalStorage(): void {
    if (!this.drawnItems) return;

    const data = this.drawnItems.toGeoJSON();

    if ((data as GeoJSONFeatureCollection).features.length === 0) {
      Notiflix.Notify.failure('No features to save');
      return;
    }

    localStorage.setItem('zoneGeojson', JSON.stringify(data));
    Notiflix.Notify.success('Saved to LocalStorage');
  }
  /**
   * Save to Server via API
   */
  //   saveToServer(): void {
  //     if (!this.drawnItems) return;
  //
  //     if (!this.zoneName.trim()) {
  //       Notiflix.Notify.failure('Please enter a zone name');
  //       return;
  //     }
  //
  //     const data = this.drawnItems.toGeoJSON() as GeoJSONFeatureCollection;
  //
  //     if (data.features.length === 0) {
  //       Notiflix.Notify.failure('No features to save');
  //       return;
  //     }
  //
  //     this.isLoading = true;
  //
  //     // Convert features to a single geometry if only one feature exists
  //     const geometry = data.features[0]?.geometry ?? null;
  //
  //     const payload = {
  //       name: this.zoneName,
  //       description: this.zoneDescription,
  //       geom: JSON.stringify(geometry),
  //       properties: JSON.stringify(data),
  //     };
  //
  //     this.http.post('/api/zones', payload).subscribe({
  //       next: (response: any) => {
  //         Notiflix.Notify.success('Zone saved successfully!');
  //         this.isLoading = false;
  //         // Redirect to zone list
  //         setTimeout(() => this.router.navigate(['/zone']), 1500);
  //       },
  //       error: (error: any) => {
  //         console.error('Error saving zone:', error);
  //         Notiflix.Notify.failure('Failed to save zone: ' + (error.error?.message ?? 'Unknown error'));
  //         this.isLoading = false;
  //       },
  //     });
  //   }

  /**
   * Load GeoJSON from LocalStorage
   */
  loadFromLocalStorage(): void {
    const stored = localStorage.getItem('zoneGeojson');
    if (stored && this.drawnItems) {
      try {
        const geojson = JSON.parse(stored);
        this.setGeojsonToMap(geojson);
        Notiflix.Notify.info('Loaded from LocalStorage');
      } catch (e) {
        console.error('Error loading from LocalStorage:', e);
      }
    }
  }

  /**
   * Clear all features
   */
  clearAll(): void {
    if (!this.drawnItems) return;

    if (confirm('Are you sure you want to clear all features?')) {
      this.drawnItems.clearLayers();
      localStorage.removeItem('zoneGeojson');
      Notiflix.Notify.info('All features cleared');
    }
  }

  /**
   * Trigger file input for loading GeoJSON
   */
  triggerFileInput(): void {
    const input2 = document.getElementById('geojson-file-input') as HTMLInputElement;
    input2.click();
  }

  /**
   * Handle file upload
   */
  onFileSelected(event: Event): void {
    const fileInput = event.target as HTMLInputElement;
    const file = fileInput.files?.[0];

    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>) => {
      try {
        const geojson = JSON.parse(e.target?.result as string);
        this.setGeojsonToMap(geojson);
        Notiflix.Notify.success('GeoJSON loaded from file');
      } catch (error) {
        Notiflix.Notify.failure('Invalid GeoJSON file');
        console.error('Error parsing file:', error);
      }
    };
    reader.readAsText(file);
    fileInput.value = '';
  }
  /**
   * Initialize Notiflix notifications
   */
  private initializeNotiflix(): void {
    Notiflix.Notify.init({
      width: '280px',
      position: 'right-bottom',
      distance: '10px',
    });
  }

  private initializeMap(geom: string): void {
    console.warn('[ZoneDetailComponent] initializeMap() called with geom:', geom);
    const geojson2: Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [-0.15, 51.52],
          [-0.15, 51.5],
          [-0.1, 51.5],
          [-0.1, 51.52],
          [-0.15, 51.52],
        ],
      ],
    };

    // config map
    const config = {
      minZoom: 7,
      maxZoom: 18,
    };
    // magnification with which the map will start
    const zoom = 17;

    //     const lat = 52.22977;
    //     const lng = 21.01178;
    const lat = 23.792159;
    const lng = 90.42055;
    const geojsonStr =
      '{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"type":"polygon"},"geometry":{"type":"Polygon","coordinates":[[[90.419953,23.792924],[90.42079,23.792408],[90.419937,23.791667],[90.419068,23.791785],[90.419315,23.792752],[90.419953,23.792924]]]}}]}';

    setTimeout(() => {
      try {
        if (this.map) {
          console.warn('[ZoneDetailComponent] Removing existing map instance...');
          this.map.remove();
        }

        const geojson = JSON.parse(geom);
        console.warn('[ZoneDetailComponent] Parsed GeoJSON:', geojson);
        const firstCoord = geojson.coordinates[0][0]; // → [-0.15, 51.52]
        const lat1 = firstCoord[0];
        const lng1 = firstCoord[1];

        console.warn('Longitude:', lat1);
        console.warn('Latitude:', lng1);

        console.warn('[ZoneDetailComponent] Creating new Leaflet map...');
        //         this.map = L.map('map').setView([-0.15, 51.52], 13);
        //         this.map = L.map('map').setView([51.51, -0.125], 2);
        // calling map
        this.map = L.map('map', config).setView([lat1, lng1], zoom);

        L.tileLayer(
          //           'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
          'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            attribution: '&copy; OpenStreetMap contributors',
          },
        ).addTo(this.map);

        // Add polygon layer
        //         const layer = L.geoJSON(geojson).addTo(this.map);

        // Fit map bounds to polygon
        //         this.map.fitBounds(layer.getBounds());
        console.warn('[ZoneDetailComponent] Map initialized with hard-coded polygon.');

        // --------------------------------------------------

        // create custom button
        this.addLocateButton();

        try {
          //           const geojson = JSON.parse(geojsonStr);

          const layer = L.geoJSON(geojson).addTo(this.map);
          const bounds = layer.getBounds();
          this.map.fitBounds(bounds);

          console.warn('[ZoneDetailComponent] Map initialized and centered on geom bounds:', bounds);
        } catch (parseError) {
          console.error('[ZoneDetailComponent] Failed to parse geom as JSON. Raw geom:', geom);
        }
      } catch (err) {
        console.error('[ZoneDetailComponent] Error initializing map:', err);
      }
    }, 0);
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
        map.locate({ setView: true, enableHighAccuracy: true });
      },
    });

    this.map.addControl(new LocateControl());
  }

  /**
   * Setup drawing tools (Leaflet Draw)
   */
  private setupDrawingTools(): void {
    if (!this.map) return;

    this.drawnItems = L.featureGroup().addTo(this.map);

    this.map.addControl(
      new (L as any).Control.Draw({
        edit: {
          featureGroup: this.drawnItems,
          poly: {
            allowIntersection: false,
          },
        },
        draw: {
          polygon: {
            allowIntersection: false,
            showArea: true,
          },
          polyline: true,
          rectangle: true,
          circle: true,
          marker: true,
          circlemarker: false,
        },
      }),
    );

    // Handle drawn features
    this.map.on((L as any).Draw.Event.CREATED, (event: any) => {
      const layer = event.layer;
      const feature = (layer.feature = layer.feature ?? {});
      const type = event.layerType;

      feature.type = feature.type ?? 'Feature';
      const props = (feature.properties = feature.properties ?? {});
      props.type = type;

      if (type === 'circle') {
        props.radius = layer.getRadius();
      }

      this.drawnItems!.addLayer(layer);
      Notiflix.Notify.success('Feature created');
    });

    // Handle edited features
    this.map.on((L as any).Draw.Event.EDITED, (event: any) => {
      Notiflix.Notify.info('Features edited');
    });

    // Handle deleted features
    this.map.on((L as any).Draw.Event.DELETED, (event: any) => {
      Notiflix.Notify.info('Features deleted');
    });
  }

  /**
   * Add custom control buttons
   */
  private addCustomControls(): void {
    if (!this.map) return;

    const customControl = L.Control.extend({
      options: {
        position: 'topright',
      },

      onAdd: (map: L.Map) => {
        const container = L.DomUtil.create('div', 'leaflet-control leaflet-action-button');

        const buttons = [
          { id: 'export-btn', title: 'Export as GeoJSON', icon: '⬇️', action: () => this.exportGeoJSON() },
          //           { id: 'save-btn', title: 'Save to Server', icon: '💾', action: () => this.saveToServer() },
          { id: 'save-local-btn', title: 'Save to LocalStorage', icon: '💿', action: () => this.saveToLocalStorage() },
          { id: 'clear-btn', title: 'Clear All', icon: '🗑️', action: () => this.clearAll() },
          { id: 'load-file-btn', title: 'Load from File', icon: '📂', action: () => this.triggerFileInput() },
        ];

        buttons.forEach(btn => {
          const button = L.DomUtil.create('a', 'leaflet-bar custom-control-button');
          button.href = '#';
          button.title = btn.title;
          button.innerHTML = btn.icon;
          button.setAttribute('role', 'button');

          L.DomEvent.disableClickPropagation(button);
          L.DomEvent.on(button, 'click', (e: Event) => {
            L.DomEvent.preventDefault(e);
            btn.action();
          });

          container.appendChild(button);
        });

        return container;
      },
    });

    this.map.addControl(new customControl());
  }

  /**
   * Add GeoJSON to map
   */
  private setGeojsonToMap(geojson: GeoJSONFeatureCollection): void {
    if (!this.map || !this.drawnItems) return;

    const feature = L.geoJSON(geojson, {
      style: () => ({
        color: '#007bff',
        weight: 2,
        opacity: 0.8,
        fillOpacity: 0.2,
      }),
      pointToLayer(geoLayer: any, latlng: L.LatLng) {
        const type = geoLayer.properties?.type;

        if (type === 'circle') {
          return new L.Circle(latlng, {
            radius: geoLayer.properties.radius ?? 50,
          });
        } else if (type === 'circlemarker') {
          return new L.CircleMarker(latlng, { radius: 10 });
        } else {
          return new L.Marker(latlng);
        }
      },
      onEachFeature: (geoLayer: any, layer: L.Layer) => {
        this.drawnItems!.addLayer(layer);

        if (geoLayer.geometry.coordinates) {
          const coordinates = geoLayer.geometry.coordinates.toString();
          const result = coordinates.match(/[^,]+,[^,]+/g) ?? [];
          layer.bindPopup(`<span>Coordinates:<br>${result.join('<br>')}</span>`);
        }
      },
    });

    this.map.fitBounds(feature.getBounds());
  }
}
