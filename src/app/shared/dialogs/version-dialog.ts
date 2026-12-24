import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { Increment, nextVersion } from '../../core/models/version';
import { InputChanges } from '../../core/thymeleaf/inputs';

export interface VersionData {
  current: string;
  /** How the data the template needs differs from the current version. */
  inputs: InputChanges;
}

@Component({
  selector: 'app-version-dialog',
  template: `
    <form class="dialog" (submit)="$event.preventDefault(); ref.close(version())">
      <h2 id="dialog-title" class="dialog-title">Save a new version</h2>
      @if (inputs.added.length || inputs.removed.length) {
        <div class="rounded-md bg-raised p-3">
          <p class="font-medium text-warn">The data this template needs has changed</p>
          @if (inputs.added.length) {
            <p>
              Now needed: <span class="font-mono text-xs">{{ inputs.added.join(', ') }}</span>
            </p>
          }
          @if (inputs.removed.length) {
            <p>
              No longer used: <span class="font-mono text-xs">{{ inputs.removed.join(', ') }}</span>
            </p>
          }
        </div>
      }
      <fieldset class="flex flex-col gap-1.5">
        <legend class="mb-3 text-muted">
          The current version is <span class="font-mono text-ink">{{ current }}</span>.
        </legend>
        @for (option of options; track option.increment) {
          <label class="choice">
            <input
              type="radio"
              name="increment"
              [value]="option.increment"
              [checked]="increment() === option.increment"
              (change)="increment.set(option.increment)"
            />
            <span class="flex-1">
              <span class="block font-medium">{{ option.label }}</span>
              <span class="text-muted">{{ option.description }}</span>
            </span>
            <span class="font-mono">{{ option.version }}</span>
          </label>
        }
      </fieldset>
      <div class="dialog-actions">
        <button type="button" class="btn btn-outline" (click)="ref.close()">Cancel</button>
        <button type="submit" class="btn btn-primary">Save {{ version() }}</button>
      </div>
    </form>
  `,
})
export class VersionDialog {
  protected readonly ref = inject<DialogRef<string>>(DialogRef);
  private readonly data = inject<VersionData>(DIALOG_DATA);
  protected readonly current = this.data.current;
  protected readonly inputs = this.data.inputs;

  protected readonly increment = signal<Increment>(
    // Callers that do not send the new data yet would break.
    this.data.inputs.added.length ? 'MAJOR' : 'PATCH',
  );
  protected readonly version = computed(() => nextVersion(this.current, this.increment()));
  protected readonly options = (
    [
      ['PATCH', 'Patch', 'Fixes and small tweaks'],
      ['MINOR', 'Minor', 'New content that stays compatible'],
      ['MAJOR', 'Major', 'Breaking changes'],
    ] as const
  ).map(([increment, label, description]) => ({
    increment,
    label,
    description,
    version: nextVersion(this.current, increment),
  }));
}
