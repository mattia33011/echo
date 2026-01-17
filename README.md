# Echo - Advanced Template Editor

**Echo** is a modern, web-based IDE designed for creating, editing, and managing HTML and text-based templates. It leverages the power of Angular 21, PrimeNG, and Monaco Editor to provide a premium developer experience with features like live Thymeleaf preview, semantic versioning, and real-time syntax highlighting.

## Key Features

### 1. Powerful Template Editor

- **Monaco Editor Integration**: Full code editing experience with syntax highlighting.
- **Thymeleaf Support**: Intelligent autocomplete for variables (`user.firstname`) and syntax highlighting for Thymeleaf attributes.
- **Live Preview**: Real-time splitting view showing how the template renders.
  - **Smart Chips**: Thymeleaf variables are visually rendered as interactive chips in the preview pane.

### 2. Template Management

- **Dashboard**: Centralized hub to view, search, and manage templates.
- **CRUD Operations**: Complete creation, read, update, and delete flows.
- **Export**: Ability to export templates to JSON for portability.

### 3. Version Control

- **Semantic Versioning**: Enforced workflow for saving changes (Patch, Minor, Major increments).
- **History**: Tracks `createdAt`, `updatedAt`, and version numbers.

### 4. Customizable UI

- **Themes**: Built-in Dark and Light modes with persistent user preference.
- **Modern Design**: Built with PrimeNG's Aura theme and customized with a Tailwind-based "EchoTheme" preset.

## Next Steps

- **Drag and Drop**: Add drag and drop functionality to the template editor.
- **AI Assistant**: Add an AI assistant to help with template creation.

## Disclaimer

**This project is developed using Antigravity**:  
I started this project to try Antigravity and I'm impressed with its capabilities.  
It helped me to create this project in a very short time, so i decided to share it with the world.  
In the future i will complete this project with new features and improvements, it is not just a demo.

## Technology Stack

- **Frontend**: Angular 21 (Standalone, Signals, RxJS)
- **UI Components**: PrimeNG 18+
- **Styling**: Tailwind CSS v4
- **Editor**: Monaco Editor
- **Backend (Mock)**: Node.js + Express (In-memory database)

## ⚡ Getting Started

### Prerequisites

- Node.js (v18+ recommended)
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

- `src/app/core`: Singleton services (API, Theme, Template, RenderEngine).
- `src/app/features`: Feature modules (Dashboard, Editor).
- `src/app/shared`: Reusable components and dialogs.
- `mock-server/`: Express.js implementation of the mock backend.
- `mocks/`: (Deprecated) Old Mockoon configuration.

## License

This project is licensed under the MIT License.
