import { provideHttpClient, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { inject, NgModule, provideAppInitializer } from '@angular/core';
import { AppConfigService } from './config/app-config.service';
import { unauthorizedInterceptor } from './interceptors/unauthorized-interceptor';

/** Importado uma única vez, no AppModule: HttpClient, CSRF e carga da configuração. */
@NgModule({
  providers: [
    provideAppInitializer(() => inject(AppConfigService).load()),
    provideHttpClient(
      withInterceptors([unauthorizedInterceptor]),
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
    ),
  ],
})
export class CoreModule { }
