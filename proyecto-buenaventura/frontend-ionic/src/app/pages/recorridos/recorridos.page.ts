import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { RecorridosService } from '../../core/services/recorridos.service';
import { VehiculosService } from '../../core/services/vehiculos.service';
import { AuthService } from '../../core/services/auth.service';
import { Recorrido } from '../../core/models/recorrido.model';
import { Vehiculo } from '../../core/models/vehiculo.model';

@Component({
  selector: 'app-recorridos',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './recorridos.page.html',
  styleUrls: ['./recorridos.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RecorridosPage implements OnInit {
  private readonly recorridosService = inject(RecorridosService);
  private readonly vehiculosService = inject(VehiculosService);
  private readonly authService = inject(AuthService);

  recorridos: Recorrido[] = [];
  vehiculos: Vehiculo[] = [];

  vehiculoSeleccionado?: Vehiculo;
  rutaSeleccionada?: { id: string; nombre: string };

  ngOnInit(): void {
    const session = this.authService.getSession();
    if (!session) {
      return;
    }

    // Cargar recorridos
    this.recorridosService.list().subscribe({
      next: (recorridos: Recorrido[]) => (this.recorridos = recorridos),
      error: (error: unknown) => console.error(error)
    });

    // Cargar vehículos
    this.vehiculosService.list().subscribe({
      next: (vehiculos: Vehiculo[]) => (this.vehiculos = vehiculos),
      error: (error: unknown) => console.error(error)
    });
  }

  onIniciarRecorrido() {
    if (!this.vehiculoSeleccionado?.id || !this.rutaSeleccionada?.id) {
      console.error('Faltan selecciones: vehículo y ruta');
      return;
    }

    this.recorridosService
      .iniciar({
        ruta_id: this.rutaSeleccionada.id,
        vehiculo_id: this.vehiculoSeleccionado.id
      })
      .subscribe({
        next: resp => console.log('Recorrido iniciado', resp),
        error: err => console.error('Error al iniciar recorrido', err)
      });
  }
}
