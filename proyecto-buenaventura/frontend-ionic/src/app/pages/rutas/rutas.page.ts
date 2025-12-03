import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { RutasService } from '../../core/services/rutas.service';
import { AuthService } from '../../core/services/auth.service';
import { Ruta } from '../../core/models/ruta.model';

@Component({
  selector: 'app-rutas',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './rutas.page.html',
  styleUrls: ['./rutas.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RutasPage implements OnInit {
  private readonly rutasService = inject(RutasService);
  private readonly authService = inject(AuthService);

  routes: Ruta[] = [];

  ngOnInit(): void {
    const session = this.authService.getSession();
    if (!session) {
      return;
    }
    this.rutasService.list().subscribe({
      next: (rutas: Ruta[]) => (this.routes = rutas),
      error: (error: unknown) => console.error(error)
    });
  }
}
