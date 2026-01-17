const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const crypto = require('crypto');

const app = express();
const port = 3000;

app.use(cors());
app.use(bodyParser.json());

// In-memory version of "DB"
let templates = [
  {
    id: '46570c4f-adf2-4f70-bf8b-bb6441ff798e',
    name: 'Welcome Email',
    type: 'HTML',
    syntax: 'HTML',
    renderEngine: 'THYMELEAF',
    version: '1.0.0',
    content: '<h1>Welcome, [(${user.firstname})]!</h1>',
    createdAt: new Date('2024-01-17T10:00:00').toISOString(),
    updatedAt: new Date('2024-01-17T10:00:00').toISOString(),
  },
  {
    id: '8d9e0f1a-2b3c-4d5e-6f7g-8h9i0j1k2l3m',
    name: 'Password Reset',
    type: 'HTML',
    syntax: 'HTML',
    renderEngine: 'THYMELEAF',
    version: '1.1.0',
    content: '<p>Click <a href="@{/reset}">here</a> to reset your password.</p>',
    createdAt: new Date('2024-01-17T11:00:00').toISOString(),
    updatedAt: new Date('2024-01-17T11:00:00').toISOString(),
  },
];

// Routes
app.get('/api/templates', (req, res) => {
  res.json(templates);
});

app.get('/api/templates/:id', (req, res) => {
  const template = templates.find((t) => t.id === req.params.id);
  if (template) {
    res.json(template);
  } else {
    res.status(404).json({ message: 'Template not found' });
  }
});

app.post('/api/templates', (req, res) => {
  const newTemplate = {
    id: crypto.randomUUID(),
    name: req.body.name,
    type: req.body.type,
    syntax: req.body.syntax || 'HTML',
    renderEngine: req.body.renderEngine || 'NONE',
    version: req.body.version || '1.0.0',
    content: req.body.content || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  templates.push(newTemplate);
  res.status(201).json(newTemplate);
});

app.put('/api/templates/:id', (req, res) => {
  const index = templates.findIndex((t) => t.id === req.params.id);
  if (index !== -1) {
    const updatedTemplate = {
      ...templates[index],
      ...req.body,
      updatedAt: new Date().toISOString(),
    };
    // Ensure id remains consistent
    updatedTemplate.id = req.params.id;
    templates[index] = updatedTemplate;
    res.json(updatedTemplate);
  } else {
    res.status(404).json({ message: 'Template not found' });
  }
});

app.delete('/api/templates/:id', (req, res) => {
  const initialLength = templates.length;
  templates = templates.filter((t) => t.id !== req.params.id);
  if (templates.length < initialLength) {
    res.status(200).send();
  } else {
    res.status(404).json({ message: 'Template not found' });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Echo Mock Server listening at http://localhost:${port}`);
});
