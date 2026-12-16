
import { Component, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonCard,
  IonCardContent,
  IonBadge,
  IonInput,
  IonItem,
  IonLabel
} from '@ionic/angular/standalone';

import { Geolocation, Position } from '@capacitor/geolocation';
import { Motion } from '@capacitor/motion';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import * as L from 'leaflet';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonCard,
    IonCardContent,
    IonBadge,
    IonInput,
    IonItem,
    IonLabel
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <div class="tag">
          ISW-307 · SEMANA 06
          <ion-badge color="success">CAPACITOR</ion-badge>
        </div>
        <ion-title>GeoSensores</ion-title>
        <p class="sub">Geolocalización y sensores del dispositivo</p>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <main>
        <h2>
          📍 MAPA INTERACTIVO
          <ion-badge [color]="inside ? 'success' : 'warning'">
            {{ fenceText }}
          </ion-badge>
        </h2>

        <div id="map"></div>

        <h2>🌐 MI POSICIÓN ACTUAL</h2>

        <ion-card>
          <ion-card-content>
            <b>COORDENADAS GPS</b>
            <p>Latitud: {{ pos?.latitude ?? 'Sin lectura' }}</p>
            <p>Longitud: {{ pos?.longitude ?? 'Sin lectura' }}</p>
            <p>
              Precisión:
              {{ pos ? (pos.accuracy | number:'1.0-1') + ' m' : '—' }}
            </p>
            <p>Altitud: {{ pos?.altitude ?? '—' }} m</p>
          </ion-card-content>
        </ion-card>

        <ion-button expand="block" (click)="getPosition()">
          OBTENER UBICACIÓN
        </ion-button>

        <ion-button
          expand="block"
          color="success"
          (click)="toggleWatch()">
          {{ watching ? 'DETENER RASTREO' : 'INICIAR RASTREO CONTINUO' }}
        </ion-button>

        <p class="status">{{ error || message }}</p>

        <h2>🧭 GEOFENCING · HAVERSINE</h2>

        <ion-card>
          <ion-card-content>
            <ion-item>
              <ion-label position="stacked">Latitud de referencia</ion-label>
              <ion-input
                type="number"
                [(ngModel)]="fLat"
                (ionChange)="calcFence()">
              </ion-input>
            </ion-item>

            <ion-item>
              <ion-label position="stacked">Longitud</ion-label>
              <ion-input
                type="number"
                [(ngModel)]="fLng"
                (ionChange)="calcFence()">
              </ion-input>
            </ion-item>

            <ion-item>
              <ion-label position="stacked">Radio (m)</ion-label>
              <ion-input
                type="number"
                [(ngModel)]="radius"
                (ionChange)="calcFence()">
              </ion-input>
            </ion-item>

            <h3>
              {{
                distance === null
                  ? 'Esperando GPS'
                  : 'Distancia: ' + (distance | number:'1.0-1') + ' m'
              }}
            </h3>
          </ion-card-content>
        </ion-card>

        <h2>📳 ACELERÓMETRO</h2>

        <ion-card>
          <ion-card-content>
            <div class="axes">
              <span>X <b>{{ x | number:'1.2-2' }}</b></span>
              <span>Y <b>{{ y | number:'1.2-2' }}</b></span>
              <span>Z <b>{{ z | number:'1.2-2' }}</b></span>
            </div>

            <ion-button
              expand="block"
              color="danger"
              (click)="toggleMotion()">
              {{ motionOn ? 'DETENER SENSOR' : 'ACTIVAR ACELERÓMETRO' }}
            </ion-button>

            <p>
              {{ motionOn ? 'Sensor activo' : 'Sensor inactivo' }}
              ·
              {{ shake ? 'Movimiento fuerte detectado' : 'Sin evento' }}
            </p>
          </ion-card-content>
        </ion-card>

        <footer>GeoSensores · ISW-307</footer>
      </main>
    </ion-content>
  `,
  styles: [`
    :host {
      color: #eaf0f8;
    }

    ion-toolbar {
      --background: #0b1424;
      color: white;
      padding: 8px 16px;
    }

    .tag {
      color: #3bd6b5;
      font-weight: 800;
      font-size: 12px;
    }

    .tag ion-badge {
      float: right;
    }

    ion-title {
      font-size: 28px;
      color: #3bd6b5;
      font-weight: 800;
      padding: 8px 0;
    }

    .sub {
      color: #9eacc0;
      margin: 0;
      font-size: 12px;
    }

    main {
      max-width: 700px;
      margin: auto;
      padding: 12px 16px 30px;
    }

    h2 {
      font-size: 13px;
      color: #3bd6b5;
      margin: 20px 0 10px;
      display: flex;
      justify-content: space-between;
    }

    #map {
      height: 280px;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid #40516a;
    }

    ion-card {
      background: #1b293b;
      color: #eef3fa;
      border: 1px solid #34465e;
      border-radius: 16px;
      box-shadow: none;
    }

    ion-card p {
      font-family: monospace;
      color: #4bd8bc;
      font-size: 13px;
    }

    ion-item {
      --background: #26364a;
      --color: white;
    }

    ion-button {
      font-weight: 800;
      --border-radius: 12px;
    }

    .status {
      color: #ff8c8c;
      font-size: 12px;
    }

    .axes {
      display: flex;
      justify-content: space-around;
      margin: 12px 0;
    }

    .axes span {
      background: #26364a;
      padding: 14px;
      border-radius: 12px;
      color: #f6c45a;
    }

    .axes b {
      display: block;
      color: white;
      font-size: 20px;
    }

    h3 {
      color: #f6c45a;
    }

    footer {
      text-align: center;
      color: #8190a6;
      font-size: 10px;
      padding: 20px;
    }
  `]
})
export class HomePage implements AfterViewInit, OnDestroy {

  pos: Position['coords'] | null = null;

  watching = false;
  motionOn = false;

  error = '';
  message = 'Listo para solicitar ubicación.';

  x = 0;
  y = 0;
  z = 0;
  shake = false;

  fLat = 19.4517;
  fLng = -70.697;
  radius = 500;

  distance: number | null = null;
  inside = false;
  fenceText = 'Sin ubicación';

  private map?: L.Map;
  private marker?: L.Marker;
  private circle?: L.Circle;

  private watchId: string | null = null;
  private browserWatchId: number | null = null;

  private motion?: PluginListenerHandle;
  private lastShake = 0;

  ngAfterViewInit() {
    setTimeout(() => this.initMap(), 250);
  }

  ngOnDestroy() {
    void this.stopWatch();
    void this.stopMotion();
    this.map?.remove();
  }

  initMap() {
    const el = document.getElementById('map');

    if (!el || this.map) return;

    this.map = L.map(el).setView([19.4517, -70.697], 13);

    L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }
    ).addTo(this.map);

    this.circle = L.circle(
      [this.fLat, this.fLng],
      {
        radius: this.radius,
        color: '#f5b942',
        fillOpacity: 0.12
      }
    ).addTo(this.map);

    setTimeout(() => this.map?.invalidateSize(), 200);
  }

  async permissions() {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    let p = await Geolocation.checkPermissions();

    if (p.location !== 'granted') {
      p = await Geolocation.requestPermissions();

      if (p.location !== 'granted') {
        throw new Error('Permiso de ubicación denegado. Actívalo en Ajustes.');
      }
    }
  }

  async getPosition() {
    this.error = '';

    try {
      if (Capacitor.isNativePlatform()) {
        await this.permissions();

        const p = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        });

        this.applyValues(
          p.coords.latitude,
          p.coords.longitude,
          p.coords.accuracy,
          p.coords.altitude
        );
      } else {
        if (!navigator.geolocation) {
          throw new Error('Este navegador no admite geolocalización.');
        }

        navigator.geolocation.getCurrentPosition(
          (p) => {
            this.applyValues(
              p.coords.latitude,
              p.coords.longitude,
              p.coords.accuracy,
              p.coords.altitude
            );

            this.message = 'Ubicación actualizada desde el navegador.';
            this.error = '';
          },
          (e) => this.locationError(e),
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
          }
        );

        this.message = 'Solicitando ubicación al navegador...';
        return;
      }

      this.message = 'Ubicación actualizada desde GPS.';
    } catch (e) {
      this.locationError(e);
    }
  }

  async toggleWatch() {
    if (this.watching) {
      await this.stopWatch();
      return;
    }

    this.error = '';

    try {
      if (Capacitor.isNativePlatform()) {
        await this.permissions();

        this.watchId = await Geolocation.watchPosition(
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 1000
          },
          (p, e) => {
            if (e) {
              this.locationError(e);
            } else if (p) {
              this.applyValues(
                p.coords.latitude,
                p.coords.longitude,
                p.coords.accuracy,
                p.coords.altitude
              );

              this.message = 'Rastreo activo · nueva lectura.';
            }
          }
        );
      } else {
        if (!navigator.geolocation) {
          throw new Error('Este navegador no admite geolocalización.');
        }

        this.browserWatchId = navigator.geolocation.watchPosition(
          (p) => {
            this.applyValues(
              p.coords.latitude,
              p.coords.longitude,
              p.coords.accuracy,
              p.coords.altitude
            );

            this.message = 'Rastreo activo · nueva lectura.';
            this.error = '';
          },
          (e) => this.locationError(e),
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 1000
          }
        );
      }

      this.watching = true;
      this.message = 'Rastreo continuo iniciado.';
    } catch (e) {
      this.locationError(e);
    }
  }

  async stopWatch() {
    if (this.watchId) {
      await Geolocation.clearWatch({ id: this.watchId });
      this.watchId = null;
    }

    if (this.browserWatchId !== null) {
      navigator.geolocation.clearWatch(this.browserWatchId);
      this.browserWatchId = null;
    }

    this.watching = false;
    this.message = 'Rastreo detenido.';
  }

  applyValues(
    latitude: number,
    longitude: number,
    accuracy: number,
    altitude: number | null
  ) {
    this.pos = {
      latitude,
      longitude,
      accuracy,
      altitude,
      altitudeAccuracy: null,
      heading: null,
      speed: null
    } as Position['coords'];

    const ll: L.LatLngExpression = [latitude, longitude];

    if (!this.map) {
      this.initMap();
    }

    if (!this.marker) {
      this.marker = L.marker(ll)
        .addTo(this.map!)
        .bindPopup('Mi ubicación');
    } else {
      this.marker.setLatLng(ll);
    }

    this.map?.setView(ll, 16);
    this.calcFence();
  }

  haversine(
    a: number,
    b: number,
    c: number,
    d: number
  ) {
    const rad = (v: number) => v * Math.PI / 180;
    const R = 6371000;

    const dp = rad(c - a);
    const dl = rad(d - b);

    const h =
      Math.sin(dp / 2) ** 2 +
      Math.cos(rad(a)) *
      Math.cos(rad(c)) *
      Math.sin(dl / 2) ** 2;

    return 2 * R * Math.atan2(
      Math.sqrt(h),
      Math.sqrt(1 - h)
    );
  }

  calcFence() {
    if (!this.pos) return;

    this.distance = this.haversine(
      this.pos.latitude,
      this.pos.longitude,
      +this.fLat,
      +this.fLng
    );

    this.inside = this.distance <= +this.radius;

    this.fenceText = this.inside
      ? 'Dentro del radio'
      : 'Fuera del radio';

    this.circle
      ?.setLatLng([+this.fLat, +this.fLng])
      .setRadius(+this.radius);
  }

  async toggleMotion() {
    if (this.motionOn) {
      await this.stopMotion();
      return;
    }

    try {
      const dm = (window as any).DeviceMotionEvent;

      if (
        dm?.requestPermission &&
        await dm.requestPermission() !== 'granted'
      ) {
        throw new Error('Permiso del sensor denegado.');
      }

      this.motion = await Motion.addListener('accel', (ev) => {
        const a = ev.accelerationIncludingGravity ?? ev.acceleration;

        this.x = a.x ?? 0;
        this.y = a.y ?? 0;
        this.z = a.z ?? 0;

        const mag = Math.hypot(this.x, this.y, this.z);

        if (mag > 25 && Date.now() - this.lastShake > 1500) {
          this.shake = true;
          this.lastShake = Date.now();

          setTimeout(() => {
            this.shake = false;
          }, 1800);
        }
      });

      this.motionOn = true;
      this.error = '';
    } catch (e) {
      this.error = e instanceof Error
        ? e.message
        : 'No se pudo activar sensor.';
    }
  }

  async stopMotion() {
    await this.motion?.remove();
    this.motion = undefined;
    this.motionOn = false;
  }

  locationError(e: unknown) {
    const m = e instanceof Error ? e.message : String(e);
    const s = m.toLowerCase();

    if (s.includes('denied') || s.includes('permission') || s.includes('deneg')) {
      this.error = 'Permiso denegado: habilita ubicación en Ajustes.';
    } else if (
      s.includes('disabled') ||
      s.includes('not enabled')
    ) {
      this.error = 'GPS desactivado: activa Ubicación.';
    } else if (
      s.includes('timeout') ||
      s.includes('time')
    ) {
      this.error = 'Tiempo agotado o señal GPS insuficiente: prueba al aire libre.';
    } else if (s.includes('position unavailable')) {
      this.error = 'Ubicación no disponible. Comprueba la señal GPS.';
    } else {
      this.error = m;
    }
  }
}
