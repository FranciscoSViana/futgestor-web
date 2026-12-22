import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared-module';
import { MainLayout } from './main-layout';

describe('MainLayout', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule, RouterModule.forRoot([])],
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
