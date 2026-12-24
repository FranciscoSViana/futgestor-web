import { Component } from '@angular/core';
import { LEGAL_VERSION } from '../../legal-version';

@Component({
  selector: 'app-privacy',
  standalone: false,
  styleUrl: './legal.scss',
  templateUrl: './privacy.html',
})
export class Privacy {
  protected readonly version = LEGAL_VERSION;
}
