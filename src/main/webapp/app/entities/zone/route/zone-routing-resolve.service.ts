import { inject } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { EMPTY, Observable, of } from 'rxjs';
import { mergeMap } from 'rxjs/operators';

import { IZone } from '../zone.model';
import { ZoneService } from '../service/zone.service';

const zoneResolve = (route: ActivatedRouteSnapshot): Observable<null | IZone> => {
  const id = route.params.id;
  if (id) {
    return inject(ZoneService)
      .find(id)
      .pipe(
        mergeMap((zone: HttpResponse<IZone>) => {
          if (zone.body) {
            return of(zone.body);
          }
          inject(Router).navigate(['404']);
          return EMPTY;
        }),
      );
  }
  return of(null);
};

export default zoneResolve;
