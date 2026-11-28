import { Component } from '@angular/core';
import { Reveal } from '../../shared/reveal';

// Comment ça marche : trois étapes reliées comme un trajet
@Component({
  selector: 'app-steps',
  imports: [Reveal],
  templateUrl: './steps.html',
  styleUrl: './steps.css',
})
export class Steps {}
