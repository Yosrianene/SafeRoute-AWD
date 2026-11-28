import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// Composant racine : il affiche seulement la page choisie par le routeur (voir app.routes.ts)
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
