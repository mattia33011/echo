import { Component, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { RadioButtonModule } from 'primeng/radiobutton';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';

@Component({
  selector: 'app-versioning-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, RadioButtonModule],
  templateUrl: './versioning-dialog.component.html',
})
export class VersioningDialogComponent {
  ref = inject(DynamicDialogRef);
  config = inject(DynamicDialogConfig);

  incrementType: 'PATCH' | 'MINOR' | 'MAJOR' = 'PATCH';

  getNextVersion(type: 'PATCH' | 'MINOR' | 'MAJOR'): string {
    const current = this.config.data.currentVersion as string;
    const [major, minor, patch] = current.split('.').map(Number);

    if (type === 'PATCH') {
      return `${major}.${minor}.${patch + 1}`;
    } else if (type === 'MINOR') {
      return `${major}.${minor + 1}.0`;
    } else {
      return `${major + 1}.0.0`;
    }
  }

  save() {
    this.ref.close({
      version: this.getNextVersion(this.incrementType),
    });
  }

  @HostListener('document:keydown.escape', ['$event'])
  onKeydownHandler(event: any) {
    this.cancel();
  }

  cancel() {
    this.ref.close();
  }
}
