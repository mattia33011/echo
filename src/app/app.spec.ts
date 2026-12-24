import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, input, model, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { Template, newTemplate } from './core/models/template.model';
import { Editor } from './features/editor/editor';
import { Dialogs } from './shared/dialogs/dialogs.service';
import { CodeEditor } from './shared/ui/code-editor';

// Monaco needs a real browser.
@Component({ selector: 'app-code-editor', template: '' })
class FakeCodeEditor {
  readonly value = model.required<string>();
  readonly language = input('html');
  readonly thymeleaf = input(false);
  readonly save = output<void>();
}

const template = (id: string, name: string): Template => ({
  ...newTemplate(name, 'HTML', `<p>${name}</p>`),
  id,
  version: '1.0.0',
  createdAt: '2024-01-17T10:00:00Z',
  updatedAt: '2024-01-17T10:00:00Z',
});
const TEMPLATES = [template('a', 'Welcome Email'), template('b', 'Password Reset')];

const dialogs = { confirm: vi.fn(), chooseVersion: vi.fn() };

async function open(url: string) {
  const harness = await RouterTestingHarness.create(url);
  const http = TestBed.inject(HttpTestingController);
  return { harness, http, element: harness.fixture.nativeElement as HTMLElement };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter(routes, withComponentInputBinding()),
      { provide: Dialogs, useValue: dialogs },
    ],
  });
  TestBed.overrideComponent(Editor, {
    remove: { imports: [CodeEditor] },
    add: { imports: [FakeCodeEditor] },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('Dashboard', () => {
  it('lists the templates and filters them by name', async () => {
    const { harness, http, element } = await open('/');
    http.expectOne('/api/templates').flush(TEMPLATES);
    await harness.fixture.whenStable();
    expect(element.querySelectorAll('li a')).toHaveLength(2);

    const search = element.querySelector<HTMLInputElement>('input[type=search]')!;
    search.value = 'reset';
    search.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
    expect(element.querySelector('li a')!.textContent).toContain('Password Reset');
    expect(element.querySelectorAll('li a')).toHaveLength(1);
  });

  it('says so when the API fails', async () => {
    const { harness, http, element } = await open('/');
    http.expectOne('/api/templates').flush('', { status: 500, statusText: 'Error' });
    await harness.fixture.whenStable();
    expect(element.querySelector('[role=alert]')!.textContent).toContain('could not be loaded');
  });
});

describe('Editor', () => {
  async function openEditor() {
    const context = await open('/editor/a');
    context.http.expectOne('/api/templates').flush(TEMPLATES);
    await context.harness.fixture.whenStable();
    return { ...context, editor: context.harness.routeDebugElement!.componentInstance as Editor };
  }

  it('saves the draft under the chosen version', async () => {
    const { editor, http } = await openEditor();
    expect(editor.dirty()).toBe(false);
    editor.draft.set('<p>New</p>');
    expect(editor.dirty()).toBe(true);

    dialogs.chooseVersion.mockResolvedValue('1.0.1');
    const saved = editor.saveVersion();
    await Promise.resolve();
    const request = http.expectOne('/api/templates/a');
    expect(request.request.body).toEqual({ content: '<p>New</p>', version: '1.0.1' });
    request.flush({ ...TEMPLATES[0], content: '<p>New</p>', version: '1.0.1' });
    await saved;
    expect(editor.dirty()).toBe(false);
    expect(editor.template()!.version).toBe('1.0.1');
  });

  it('saves a draft without touching the version, and drops it with the next version', async () => {
    const { editor, http } = await openEditor();
    editor.draft.set('<p>WIP</p>');
    const saved = editor.saveDraft();
    const request = http.expectOne('/api/templates/a');
    expect(request.request.body).toEqual({ draft: '<p>WIP</p>' });
    request.flush({ ...TEMPLATES[0], draft: '<p>WIP</p>' });
    await saved;
    expect(editor.dirty()).toBe(false);
    expect(editor.template()).toMatchObject({ content: '<p>Welcome Email</p>', version: '1.0.0' });

    dialogs.chooseVersion.mockResolvedValue('1.0.1');
    const versioned = editor.saveVersion();
    await Promise.resolve();
    const publish = http.expectOne('/api/templates/a');
    expect(publish.request.body).toEqual({ content: '<p>WIP</p>', version: '1.0.1', draft: null });
    publish.flush({ ...TEMPLATES[0], content: '<p>WIP</p>', version: '1.0.1', draft: null });
    await versioned;
    expect(editor.dirty()).toBe(false);
  });

  it('keeps the draft when saving fails', async () => {
    const { editor, http } = await openEditor();
    editor.draft.set('<p>New</p>');
    dialogs.chooseVersion.mockResolvedValue('1.0.1');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const saved = editor.saveVersion();
    await Promise.resolve();
    http.expectOne('/api/templates/a').flush('', { status: 500, statusText: 'Error' });
    await saved;
    expect(editor.draft()).toBe('<p>New</p>');
    expect(editor.dirty()).toBe(true);
  });

  it('asks before switching template with unsaved changes', async () => {
    const { editor, harness } = await openEditor();
    editor.draft.set('<p>New</p>');

    dialogs.confirm.mockResolvedValue(false);
    await harness.navigateByUrl('/editor/b').catch(() => {});
    expect(editor.template()!.id).toBe('a');
    expect(editor.draft()).toBe('<p>New</p>');

    dialogs.confirm.mockResolvedValue(true);
    await harness.navigateByUrl('/editor/b');
    expect(editor.template()!.id).toBe('b');
    expect(editor.draft()).toBe('<p>Password Reset</p>');
  });
});
