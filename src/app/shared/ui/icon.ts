import { Component, computed, input } from '@angular/core';

// 24x24 stroke icons, matching the rounded outline of the logo.
const PATHS = {
  back: 'M19 12H5m7 7-7-7 7-7',
  close: 'M18 6 6 18M6 6l12 12',
  code: 'm8 7-5 5 5 5m8-10 5 5-5 5',
  export: 'M12 3v12m-5-5 5 5 5-5M4 20h16',
  import: 'M12 15V3M7 8l5-5 5 5M4 20h16',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z',
  plus: 'M12 5v14M5 12h14',
  preview: 'M4 4h16v16H4zM13 4v16',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  text: 'M5 6h14M5 12h14M5 18h8',
};
export type IconName = keyof typeof PATHS;

@Component({
  selector: 'app-icon',
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg
      viewBox="0 0 24 24"
      class="size-4"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path [attr.d]="path()" />
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => PATHS[this.name()]);
}
