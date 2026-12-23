import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { NgTemplateOutlet } from '@angular/common'; // NOVO
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { Icon } from '../../shared/icon/icon'; // NOVO
import { SharedModule } from '../../shared/shared-module';
import { MainLayout } from './main-layout';

describe('MainLayout', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule, Icon, NgTemplateOutlet, RouterModule.forRoot([])], // NOVO
      declarations: [MainLayout],
      providers: [provideHttpClient(), provideHttpClientTesting()], // NOVO
    }).compileComponents();
  });

  it('mostra o menu principal e o botão Sair', async () => {
    const fixture = TestBed.createComponent(MainLayout);
    fixture.detectChanges();
    await fixture.whenStable();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('nav[aria-label="Navegação principal"]')).toBeTruthy();
    expect(el.textContent).toContain('Início');
    expect(el.textContent).toContain('Sair'); // NOVO
  });
});
