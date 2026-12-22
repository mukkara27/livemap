import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
// Type-only import: erased at build time, so Leaflet is NOT loaded on the server.
import type * as LeafletNS from 'leaflet';

type LeafletModule = typeof LeafletNS;

export type CartoBasemap = 'positron' | 'dark-matter' | 'voyager';

/**
 * Optional app-wide CARTO Basemaps API key. Provide it once in app.config.ts:
 *   { provide: CARTO_BASEMAPS_KEY, useValue: environment.cartoKey }
 * The component's `apiKey` input overrides it when set.
 */
export const CARTO_BASEMAPS_KEY = new InjectionToken<string>('CARTO_BASEMAPS_KEY');

const BASEMAP_URLS: Record<CartoBasemap, string> = {
  positron: 'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png',
  'dark-matter': 'https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png',
  voyager: 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
};

const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors ' +
  '&copy; <a href="https://carto.com/attributions">CARTO</a>';

@Component({
  selector: 'app-carto-live-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #mapEl
      class="map"
      role="region"
      [attr.aria-label]="label() ? 'Map showing ' + label() : 'Map'"
    ></div>
  `,
  styles: `
    :host {
      display: block;
      min-height: 240px;
    }
    .map {
      width: 100%;
      height: 100%;
      min-height: inherit;
    }
  `,
})
export class CartoMapComponent {
  /** Latitude in decimal degrees (-90 to 90). */
  readonly lat = input.required<number>();
  /** Longitude in decimal degrees (-180 to 180). */
  readonly lng = input.required<number>();
  /** Initial/updated zoom level (0-20). */
  readonly zoom = input(13);
  /** CARTO basemap style. */
  readonly basemap = input<CartoBasemap>('positron');
  /** Optional text shown in the marker popup and used for accessibility. */
  readonly label = input<string>('');
  /** CARTO Basemaps API key. Falls back to the CARTO_BASEMAPS_KEY token. */
  readonly apiKey = input<string>('');

  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  private readonly destroyRef = inject(DestroyRef);
  private readonly defaultKey = inject(CARTO_BASEMAPS_KEY, { optional: true }) ?? '';

  private readonly resolvedKey = computed(() => this.apiKey() || this.defaultKey);

  // Holds the Leaflet module and map once they are ready (browser only).
  private readonly ctx = signal<{ L: LeafletModule; map: LeafletNS.Map } | null>(null);
  private tileLayer?: LeafletNS.TileLayer;
  private marker?: LeafletNS.CircleMarker;

  private readonly position = computed<[number, number] | null>(() => {
    const lat = this.lat();
    const lng = this.lng();
    const valid =
      Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    return valid ? [lat, lng] : null;
  });

  constructor() {
    let destroyed = false;
    let cleanup: (() => void) | undefined;

    this.destroyRef.onDestroy(() => {
      destroyed = true;
      cleanup?.();
    });

    // afterNextRender only runs in the browser, never during SSR.
    afterNextRender(() => {
      void (async () => {
        const mod = await import('leaflet');
        // Leaflet is a UMD/CommonJS package, so the API may sit on `default`.
        const L: LeafletModule = (mod as unknown as { default?: LeafletModule }).default ?? mod;

        if (destroyed) return;

        const el = this.mapEl().nativeElement;
        const map = L.map(el, { zoomControl: true, attributionControl: true });

        // Keep the map correctly sized if its container changes size.
        const observer = new ResizeObserver(() => map.invalidateSize());
        observer.observe(el);

        cleanup = () => {
          observer.disconnect();
          map.remove();
        };

        this.ctx.set({ L, map });
      })();
    });

    // Swap the basemap whenever the style or key changes.
    effect(() => {
      const c = this.ctx();
      if (!c) return;

      const key = this.resolvedKey();
      if (!key) {
        console.warn(
          '[CartoMap] No CARTO Basemaps API key set. Tiles will show an "API key required" notice. ' +
            'Get a free key at https://carto.com/basemaps/apikey',
        );
      }

      this.tileLayer?.remove();
      this.tileLayer = c.L.tileLayer(`${BASEMAP_URLS[this.basemap()]}?key=${encodeURIComponent(key)}`, {
        attribution: ATTRIBUTION,
        maxZoom: 20,
      }).addTo(c.map);
    });

    // Re-center and move the marker whenever coordinates, zoom or label change.
    effect(() => {
      const c = this.ctx();
      const pos = this.position();
      if (!c || !pos) return;

      c.map.setView(pos, this.zoom());

      if (!this.marker) {
        this.marker = c.L.circleMarker(pos, {
          radius: 9,
          weight: 3,
          color: '#ffffff',
          fillColor: '#d6336c',
          fillOpacity: 1,
        }).addTo(c.map);
      } else {
        this.marker.setLatLng(pos);
      }

      const text = this.label();
      if (text) {
        this.marker.bindPopup(text);
      } else {
        this.marker.unbindPopup();
      }
    });
  }
}
