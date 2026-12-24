# Echo - Advanced Template Editor

**Echo** is a modern, web-based IDE designed for creating, editing, and managing HTML and text-based templates. It leverages the power of Angular 22, Angular CDK, Tailwind CSS, and Monaco Editor to provide a premium developer experience with features like live Thymeleaf preview, semantic versioning, and real-time syntax highlighting.

## Key Features

### 1. Powerful Template Editor

- **Monaco Editor Integration**: Full code editing experience with syntax highlighting.
- **Thymeleaf Support**: Intelligent autocomplete for variables (`user.firstname`) and syntax highlighting for Thymeleaf attributes.
- **Live Preview**: Real-time splitting view showing how the template renders.
  - **Smart Chips**: Thymeleaf variables are rendered as chips in the preview pane.
  - **Isolated**: The preview runs in a sandboxed iframe, so scripts in a template never execute.
- **Drafts**: `Ctrl/Cmd+S` saves a draft without creating a version. Echo asks before discarding unsaved edits.

### 2. Template Management

- **Dashboard**: Centralized hub to view, search, and manage templates.
- **Create, Edit, Import**: Create templates or import them from JSON, HTML or plain text. The mock API also supports deletion, which has no UI yet.
- **Export**: HTML, plain text (with expressions in Thymeleaf's TEXT syntax) and JSON, from the saved version or the current draft.

### 3. Version Control

- **Semantic Versioning**: Enforced workflow for saving changes (Patch, Minor, Major increments).
- **Input Changes**: Saving a version shows which data the template newly needs or no longer uses, and suggests a major version when callers must send more.
- **API Contract**: A draft is stored in the optional `draft` field. `content` and `version` always hold the last saved version.
- **History**: Tracks `createdAt`, `updatedAt`, and version numbers.

### 4. Customizable UI

- **Themes**: Built-in Dark and Light modes with persistent user preference.
- **Design Tokens**: All colors are defined once in `src/styles.css` with `light-dark()`.

## Next Steps

- **Reusable Components and Drag and Drop**: Build templates from custom components, and move blocks visually.
- **AI Assistant**: Add an AI assistant to help with template creation.

## Disclaimer

**This project is developed using Antigravity**:  
I started this project to try Antigravity and I'm impressed with its capabilities.  
It helped me to create this project in a very short time, so i decided to share it with the world.  
In the future i will complete this project with new features and improvements, it is not just a demo.

## Technology Stack

- **Frontend**: Angular 22 (Signals, Signal Forms, `httpResource`, zoneless)
- **UI Components**: Custom, on top of Angular CDK (dialogs)
- **Styling**: Tailwind CSS v4
- **Editor**: Monaco Editor
- **Backend (Mock)**: Node.js + Express (In-memory database)

## ⚡ Getting Started

### Prerequisites

- Node.js 22.22.3+, 24.15+ or 26+
- npm

### Installation

1.  Clone the repository:

    ```bash
    git clone <repository-url>
    cd echo
    ```

2.  Install dependencies:
    ```bash
    npm install
    # Also install dependencies for the mock server
    cd mock-server && npm install && cd ..
    ```

### Run Development Server

The easiest way to run the application is using the `mock` script, which starts both the Angular frontend and the Express mock backend concurrently:

```bash
npm run mock
```

- **Frontend**: `http://localhost:4200`
- **Mock API**: `http://localhost:3000`

### Manual Start

If you prefer running them separately:

1.  **Start Backend**:

    ```bash
    node mock-server/server.js
    ```

2.  **Start Frontend**:
    ```bash
    ng serve
    ```

## Project Structure

- `src/app/core`: Models, services, Thymeleaf parsing and preview, Monaco setup.
- `src/app/features`: Pages (Dashboard, Editor), loaded lazily.
- `src/app/shared`: Reusable UI components and dialogs.
- `mock-server/`: Express.js implementation of the mock backend.

## License

This project is licensed under the MIT License.
