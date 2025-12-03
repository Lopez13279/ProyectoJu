import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Ruta } from '../../../core/models/ruta.model';

@Component({
  selector: 'app-route-selector',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './route-selector.component.html',
  styleUrls: ['./route-selector.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RouteSelectorComponent {
  @Input() routes: Ruta[] = [];
  @Input() selectedRouteId: string | null = null;
  @Input() loading = false;
  @Output() routeSelected = new EventEmitter<string>();

  onSelect(routeId: string): void {
    this.routeSelected.emit(routeId);
  }
}
