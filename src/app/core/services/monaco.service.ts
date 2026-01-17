import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class MonacoService {
  private monacoLoaded: Promise<void> | null = null;

  async initMonaco(container: HTMLElement, options: any): Promise<any> {
    if (!this.monacoLoaded) {
      this.monacoLoaded = this.loadMonaco();
    }
    await this.monacoLoaded;
    return (window as any).monaco.editor.create(container, options);
  }

  private loadMonaco(): Promise<void> {
    return new Promise((resolve) => {
      if ((window as any).monaco) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'assets/monaco/vs/loader.js';
      script.onload = () => {
        const require = (window as any).require;

        // Configure Monaco Environment for Workers
        (window as any).MonacoEnvironment = {
          getWorkerUrl: function (workerId: any, label: any) {
            return `data:text/javascript;charset=utf-8,${encodeURIComponent(`
              self.MonacoEnvironment = {
                baseUrl: '${window.location.origin}/assets/monaco/vs'
              };
              importScripts('${window.location.origin}/assets/monaco/vs/base/worker/workerMain.js');`)}`;
          },
        };

        require.config({ paths: { vs: 'assets/monaco/vs' } });
        require(['vs/editor/editor.main'], () => {
          resolve();
        });
      };
      document.body.appendChild(script);
    });
  }
}
