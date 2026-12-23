import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GroupSessionService } from '../../../core/services/group-session.service';
import { PlanApiService } from './plan-api.service';

describe('PlanApiService', () => {
    let service: PlanApiService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }) } },
            ],
        });
        service = TestBed.inject(PlanApiService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('reads the monthly fee and the policy of the group', () => {
        service.getMonthlyFee().subscribe();
        http.expectOne('/api/v1/g/tqfc/monthly-fee').flush({ currentFee: 50, history: [] });
        service.getFeePolicy().subscribe();
        http.expectOne('/api/v1/g/tqfc/fee-policy').flush({});
    });

    it('sets the monthly fee with an optional starting month', () => {
        service.setMonthlyFee(55, '2027-01').subscribe();
        const req = http.expectOne('/api/v1/g/tqfc/monthly-fee');
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual({ amount: 55, effectiveFrom: '2027-01' });
        req.flush({ currentFee: 50, history: [] });
    });

    it('updates the policy', () => {
        const policy = { goalkeeperExempt: false, onLeaveCharged: true, midMonthEntry: 'FULL' as const };
        service.updateFeePolicy(policy).subscribe();
        const req = http.expectOne('/api/v1/g/tqfc/fee-policy');
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual(policy);
        req.flush(policy);
    });
});
