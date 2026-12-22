import { Component } from '@angular/core';
import { CartoMapComponent } from './carto-live-map/carto-live-map';

@Component({
  selector: 'app-root',
  imports: [CartoMapComponent],
  template: `
    <app-carto-live-map
      style="height: 800px"
      [lat]="30.498074"
      [lng]="-97.751034"
      [zoom]="12"
      basemap="positron"
      label="Round Rock, TX"
    />
  `,
  })


export class App {
 
}


