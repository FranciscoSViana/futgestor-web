import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Icon } from './icon/icon'; // NOVO
import { MonthInput } from './month-input/month-input'; // NOVO

@NgModule({
  imports: [CommonModule, RouterModule, Icon, MonthInput], // ALTERADO
  exports: [CommonModule, RouterModule, Icon, MonthInput], // ALTERADO
})
export class SharedModule { }
