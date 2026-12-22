import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CartoLiveMap } from './carto-live-map';

describe('CartoLiveMap', () => {
  let component: CartoLiveMap;
  let fixture: ComponentFixture<CartoLiveMap>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CartoLiveMap],
    }).compileComponents();

    fixture = TestBed.createComponent(CartoLiveMap);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
