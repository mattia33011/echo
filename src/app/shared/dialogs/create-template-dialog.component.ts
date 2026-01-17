import { Component, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectButtonModule } from 'primeng/selectbutton';
import { DynamicDialogRef } from 'primeng/dynamicdialog';
import { TemplateService } from '../../core/services/template.service';

@Component({
  selector: 'app-create-template-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, SelectButtonModule],
  templateUrl: './create-template-dialog.component.html',
})
export class CreateTemplateDialogComponent {
  ref = inject(DynamicDialogRef);
  templateService = inject(TemplateService);

  name = '';
  types = [
    { label: 'HTML', value: 'HTML' },
    { label: 'Plain Text', value: 'TEXT' },
  ];
  selectedType: 'HTML' | 'TEXT' = 'HTML';

  create() {
    if (!this.name.trim()) return;

    const newTemplate = this.templateService.create({
      name: this.name,
      type: this.selectedType,
      syntax: this.selectedType === 'HTML' ? 'HTML' : 'TXT',
      renderEngine: this.selectedType === 'HTML' ? 'THYMELEAF' : 'NONE',
      content: this.selectedType === 'HTML' ? '<h1>Hello World</h1>' : 'Hello World',
    });

    this.ref.close(newTemplate);
  }

  @HostListener('document:keydown.escape', ['$event'])
  onKeydownHandler(event: any) {
    this.cancel();
  }

  cancel() {
    this.ref.close();
  }
}
