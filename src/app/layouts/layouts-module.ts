import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared-module';
import { LayoutsRoutingModule } from './layouts-routing-module';
import { MainLayout } from './main-layout/main-layout';

@NgModule({
  declarations: [MainLayout],
  imports: [SharedModule, LayoutsRoutingModule],
})
export class LayoutsModule { }
