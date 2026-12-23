import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GroupSessionService } from '../../../core/services/group-session.service';
import { ExemptionApiService } from './exemption-api.service';
import { SurchargeApiService } from './surcharge-api.service';
import { VenueApiService } from './venue-api.service';

describe('plan API services', () => {
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    function expectCall(url: string, method: string, body?: unknown) {
        const req = http.expectOne(url);
        expect(req.request.method).toBe(method);
        if (body !== undefined) {
            expect(req.request.body).toEqual(body);
        }
        req.flush({});
    }

    it('surcharges: create, adjust, deactivate and exempt', () => {
        const api = TestBed.inject(SurchargeApiService);
        api.create({ name: 'Churrasco', amount: 30, firstMonth: '2027-01', recurring: false }).subscribe();
        expectCall('/api/v1/g/tqfc/surcharges', 'POST', { name: 'Churrasco', amount: 30, firstMonth: '2027-01', recurring: false });
        api.adjustAmount('s1', '2027-02', 35).subscribe();
        expectCall('/api/v1/g/tqfc/surcharges/s1/amount', 'PUT', { effectiveFrom: '2027-02', amount: 35 });
        api.deactivate('s1', '2027-03').subscribe();
        expectCall('/api/v1/g/tqfc/surcharges/s1/deactivate', 'POST', { fromMonth: '2027-03' });
        api.changeExemption('s1', 'm1', 'EXEMPT').subscribe();
        expectCall('/api/v1/g/tqfc/surcharges/s1/exemptions', 'POST', { memberId: 'm1', action: 'EXEMPT' });
        api.list().subscribe();
        expectCall('/api/v1/g/tqfc/surcharges', 'GET');
    });

    it('exemptions: grant and end', () => {
        const api = TestBed.inject(ExemptionApiService);
        api.grant({ memberId: 'm1', from: '2027-01', until: null, reason: null }).subscribe();
        expectCall('/api/v1/g/tqfc/fee-exemptions', 'POST', { memberId: 'm1', from: '2027-01', until: null, reason: null });
        api.end('e1', '2027-06').subscribe();
        expectCall('/api/v1/g/tqfc/fee-exemptions/e1/end', 'PUT', { until: '2027-06' });
    });

    it('venues: create, rename, rent and status', () => {
        const api = TestBed.inject(VenueApiService);
        api.create({ name: 'Arena', monthlyRent: 800, effectiveFrom: null }).subscribe();
        expectCall('/api/v1/g/tqfc/venues', 'POST', { name: 'Arena', monthlyRent: 800, effectiveFrom: null });
        api.rename('v1', 'Arena Sul').subscribe();
        expectCall('/api/v1/g/tqfc/venues/v1', 'PUT', { name: 'Arena Sul' });
        api.changeRent('v1', '2027-02', 900).subscribe();
        expectCall('/api/v1/g/tqfc/venues/v1/rent', 'PUT', { effectiveFrom: '2027-02', monthlyRent: 900 });
        api.changeStatus('v1', 'DEACTIVATE').subscribe();
        expectCall('/api/v1/g/tqfc/venues/v1/status', 'POST', { action: 'DEACTIVATE' });
    });
});
