import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Icon } from './icon/icon'; // NOVO

@NgModule({
  imports: [CommonModule, RouterModule, Icon], // NOVO
  exports: [CommonModule, RouterModule, Icon], // NOVO
})
export class SharedModule { }
