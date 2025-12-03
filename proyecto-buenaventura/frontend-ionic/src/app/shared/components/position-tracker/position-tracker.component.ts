import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { ProximidadResultado } from '../../utils/distance.utils';

@Component({
  selector: 'app-position-tracker',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './position-tracker.component.html',
  styleUrls: ['./position-tracker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PositionTrackerComponent {
  @Input() proximidad: ProximidadResultado | null = null;
  @Input() tracking = false;
  @Input() lastUpdate?: Date;
}
