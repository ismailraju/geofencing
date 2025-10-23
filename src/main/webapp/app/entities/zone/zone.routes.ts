import { Routes } from '@angular/router';

import { UserRouteAccessService } from 'app/core/auth/user-route-access.service';
import { ASC } from 'app/config/navigation.constants';
import ZoneResolve from './route/zone-routing-resolve.service';

const zoneRoute: Routes = [
  {
    path: '',
    loadComponent: () => import('./list/zone.component').then(m => m.ZoneComponent),
    data: {
      defaultSort: `id,${ASC}`,
    },
    canActivate: [UserRouteAccessService],
  },
  {
    path: ':id/view',
    loadComponent: () => import('./detail/zone-detail.component').then(m => m.ZoneDetailComponent),
    resolve: {
      zone: ZoneResolve,
    },
    canActivate: [UserRouteAccessService],
  },
  {
    path: 'new',
    loadComponent: () => import('./update/zone-update.component').then(m => m.ZoneUpdateComponent),
    resolve: {
      zone: ZoneResolve,
    },
    canActivate: [UserRouteAccessService],
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./update/zone-update.component').then(m => m.ZoneUpdateComponent),
    resolve: {
      zone: ZoneResolve,
    },
    canActivate: [UserRouteAccessService],
  },
];

export default zoneRoute;
