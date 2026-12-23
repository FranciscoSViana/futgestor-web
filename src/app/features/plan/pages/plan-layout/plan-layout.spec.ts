import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../../../shared/shared-module';
import { PlanLayout } from './plan-layout';

describe('PlanLayout', () => {
    it('shows the four plan sections as navigation links', () => {
        TestBed.configureTestingModule({
            imports: [SharedModule, RouterModule.forRoot([])],
            declarations: [PlanLayout],
        });
        const fixture = TestBed.createComponent(PlanLayout);
        fixture.detectChanges();
        const labels = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('nav a')).map((a) =>
            a.textContent?.trim(),
        );
        expect(labels).toEqual(['Valores', 'Acréscimos', 'Isenções', 'Quadras']);
    });
});
