import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared-module';
import { Landing } from './pages/landing/landing';
import { Privacy } from './pages/legal/privacy';
import { Terms } from './pages/legal/terms';
import { PublicRoutingModule } from './public-routing-module';

@NgModule({
  declarations: [Landing, Terms, Privacy],
  imports: [SharedModule, PublicRoutingModule],
})
export class PublicModule { }
