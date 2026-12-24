import { Component } from '@angular/core';
import { LEGAL_VERSION } from '../../legal-version';

@Component({
  selector: 'app-terms',
  standalone: false,
  styleUrl: './legal.scss',
  templateUrl: './terms.html',
})
export class Terms {
  protected readonly version = LEGAL_VERSION;
}
