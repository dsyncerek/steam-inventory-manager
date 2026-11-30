import { DOCUMENT, inject, InjectionToken } from '@angular/core';

export const EXTERNAL_NAVIGATION = new InjectionToken<(url: string) => void>('EXTERNAL_NAVIGATION', {
  factory: () => {
    const location = inject(DOCUMENT).location;
    return (url: string) => {
      location.assign(url);
    };
  },
});
