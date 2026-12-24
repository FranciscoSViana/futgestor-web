import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { NgTemplateOutlet } from '@angular/common'; // NOVO
import { Component, signal } from '@angular/core'; // NOVO
import { TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router'; // ALTERADO
import { GroupSessionService } from '../../core/services/group-session.service'; // NOVO
import { Icon } from '../../shared/icon/icon'; // NOVO
import { SharedModule } from '../../shared/shared-module';
import { MainLayout } from './main-layout';

@Component({ template: '', standalone: true }) // NOVO
class Vazia {} // NOVO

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

  it('destaca só o item mais específico no menu (Relatórios, não Cobranças)', async () => { // NOVO
    TestBed.resetTestingModule(); // NOVO
    await TestBed.configureTestingModule({ // NOVO
      imports: [ // NOVO
        SharedModule, // NOVO
        Icon, // NOVO
        NgTemplateOutlet, // NOVO
        RouterModule.forRoot([ // NOVO
          { path: 'g/:slug/billing', component: Vazia }, // NOVO
          { path: 'g/:slug/billing/reports', component: Vazia }, // NOVO
        ]), // NOVO
      ], // NOVO
      declarations: [MainLayout], // NOVO
      providers: [ // NOVO
        provideHttpClient(), // NOVO
        provideHttpClientTesting(), // NOVO
        { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc', role: 'MANAGER', fullName: 'Gestor Teste' }) } }, // NOVO
      ], // NOVO
    }).compileComponents(); // NOVO

    const fixture = TestBed.createComponent(MainLayout); // NOVO
    await TestBed.inject(Router).navigateByUrl('/g/tqfc/billing/reports'); // NOVO
    fixture.detectChanges(); // NOVO
    await fixture.whenStable(); // NOVO
    fixture.detectChanges(); // NOVO

    const ativos = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.nav-link.active')) // NOVO
      .map((a) => a.textContent?.trim()); // NOVO
    // O menu aparece duas vezes (lateral e barra do celular): compara os itens distintos. // NOVO
    expect(new Set(ativos).size).toBe(1); // NOVO
    expect(ativos[0]).toContain('Relatórios'); // NOVO
  }); // NOVO
});
