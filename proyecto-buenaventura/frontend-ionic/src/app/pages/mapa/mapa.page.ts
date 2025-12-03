import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { MapComponent } from '../../shared/components/map/map.component';

@Component({
  selector: 'app-mapa-publico',
  standalone: true,
  imports: [CommonModule, IonicModule, MapComponent],
  templateUrl: './mapa.page.html',
  styleUrls: ['./mapa.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MapaPage {
  readonly center = { lat: 3.8801, lng: -77.0312 };
}
