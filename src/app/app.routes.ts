import { Routes } from '@angular/router';
import { Home } from './home/home';
import { CartoMapComponent } from './carto-live-map/carto-live-map';

export const routes: Routes = [
     { path: '', component: Home, title: 'Home' },
     { path: 'home', component: Home, title: 'Home' },
     { path: 'map', component: CartoMapComponent, title: 'Map' },
];
