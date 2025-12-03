import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { RecorridosService } from '../../core/services/recorridos.service';
import { AuthService } from '../../core/services/auth.service';
import { Recorrido } from '../../core/models/recorrido.model';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './historial.page.html',
  styleUrls: ['./historial.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HistorialPage implements OnInit {
  private readonly recorridosService = inject(RecorridosService);
  private readonly authService = inject(AuthService);

  historial: Recorrido[] = [];

  ngOnInit(): void {
    const session = this.authService.getSession();
    if (!session) {
      return;
    }
    this.recorridosService.list().subscribe({
      next: (recorridos: Recorrido[]) => (this.historial = recorridos.slice(0, 5)),
      error: (error: unknown) => console.error(error)
    });
  }
}
