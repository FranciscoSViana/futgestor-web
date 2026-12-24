import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { NotificationSettings, NotificationSettingsInput } from '../../../core/models/billing-notification';
import { GroupUrlService } from '../../../core/services/group-url.service';

/** Cliente de /g/{slug}/billing/notifications/settings. Só gestor (o back confere). */
@Service()
export class BillingNotificationApiService {
    private readonly http = inject(HttpClient);
    private readonly urls = inject(GroupUrlService);

    settings(): Observable<NotificationSettings> {
        return this.http.get<NotificationSettings>(this.urls.url('billing/notifications/settings'));
    }

    update(input: NotificationSettingsInput): Observable<NotificationSettings> {
        return this.http.put<NotificationSettings>(this.urls.url('billing/notifications/settings'), input);
    }
}
