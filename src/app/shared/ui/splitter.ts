import { Directive, ElementRef, inject, model } from '@angular/core';

const MIN = 20;
const MAX = 80;

/** A draggable divider. `ratio` is the share of the parent's width, in %, left of the divider. */
@Directive({
  selector: '[appSplitter]',
  host: {
    role: 'separator',
    tabindex: '0',
    'aria-orientation': 'vertical',
    'aria-valuemin': '20',
    'aria-valuemax': '80',
    '[attr.aria-valuenow]': 'ratio()',
    '(pointerdown)': 'start($event)',
    '(pointermove)': 'move($event)',
    '(keydown.arrowLeft)': 'set(ratio() - 5)',
    '(keydown.arrowRight)': 'set(ratio() + 5)',
    '(dblclick)': 'set(50)',
  },
})
export class Splitter {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly ratio = model(50);

  protected set(value: number) {
    this.ratio.set(Math.round(Math.min(MAX, Math.max(MIN, value))));
  }

  protected start(event: PointerEvent) {
    // Capturing keeps the drag alive while the pointer is over the preview iframe.
    this.element.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  protected move(event: PointerEvent) {
    if (!this.element.hasPointerCapture(event.pointerId)) return;
    const { left, width } = this.element.parentElement!.getBoundingClientRect();
    this.set(((event.clientX - left) / width) * 100);
  }
}
