import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { 
  IonContent, 
  IonCard, 
  IonCardHeader, 
  IonCardTitle, 
  IonCardContent,
  IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { mapOutline, carOutline } from 'ionicons/icons';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonIcon
  ],
  template: `
    <ion-content class="ion-padding">
      <div class="home-container">
        <div class="header">
          <h1>Sistema de Recolección</h1>
          <h2>Buenaventura</h2>
        </div>

        <div class="cards-container">
          <ion-card button (click)="goToCiudadano()" class="user-card">
            <ion-card-header>
              <ion-icon name="map-outline" size="large" color="primary"></ion-icon>
              <ion-card-title>Soy Ciudadano</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              Consulta en tiempo real la ubicación de los camiones recolectores cercanos
            </ion-card-content>
          </ion-card>

          <ion-card button (click)="goToConductor()" class="user-card">
            <ion-card-header>
              <ion-icon name="car-outline" size="large" color="success"></ion-icon>
              <ion-card-title>Soy Conductor</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              Inicia sesión con la placa del vehículo para gestionar recorridos
            </ion-card-content>
          </ion-card>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .home-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100%;
      padding: 20px;
    }

    .header {
      text-align: center;
      margin-bottom: 40px;
    }

    .header h1 {
      font-size: 2rem;
      font-weight: 700;
      color: var(--ion-color-primary);
      margin: 0;
    }

    .header h2 {
      font-size: 1.5rem;
      font-weight: 400;
      color: var(--ion-color-medium);
      margin: 8px 0 0;
    }

    .cards-container {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 20px;
      width: 100%;
      max-width: 800px;
    }

    .user-card {
      margin: 0;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .user-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
    }

    ion-card-header {
      text-align: center;
      padding: 24px 16px 16px;
    }

    ion-card-header ion-icon {
      margin-bottom: 12px;
    }

    ion-card-title {
      font-size: 1.3rem;
      font-weight: 600;
    }

    ion-card-content {
      text-align: center;
      font-size: 0.95rem;
      color: var(--ion-color-medium);
      padding: 16px;
    }

    @media (max-width: 640px) {
      .header h1 {
        font-size: 1.6rem;
      }

      .header h2 {
        font-size: 1.2rem;
      }

      .cards-container {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class HomePage {
  constructor(private router: Router) {
    addIcons({ mapOutline, carOutline });
  }

  goToCiudadano(): void {
    this.router.navigate(['/mapa-publico']);
  }

  goToConductor(): void {
    this.router.navigate(['/login']);
  }
}
