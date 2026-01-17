import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FileUploadModule } from 'primeng/fileupload';
import { DynamicDialogRef } from 'primeng/dynamicdialog';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-import-dialog',
  standalone: true,
  imports: [CommonModule, FileUploadModule],
  templateUrl: './import-dialog.component.html',
  providers: [MessageService],
})
export class ImportDialogComponent {
  ref = inject(DynamicDialogRef);
  messageService = inject(MessageService);

  uploadedFiles: any[] = [];

  exampleJson = `{
  "name": "My Template",
  "content": "<h1>Hello</h1>",
  "type": "HTML",
  "syntax": "HTML",
  "renderEngine": "THYMELEAF"
}`;

  onUpload(event: any) {
    const file = event.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        try {
          const content = JSON.parse(e.target.result);
          if (content.name && content.content) {
            this.ref.close(content);
          } else {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Invalid JSON format. Check the example.',
            });
            // Clear the file upload to allow retrying
            event.files = [];
          }
        } catch (err) {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Could not parse JSON file.',
          });
          event.files = [];
        }
      };
      reader.readAsText(file);
    }
  }
}
