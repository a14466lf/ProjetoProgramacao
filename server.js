const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const profiles = [
  {
    id: 1,
    name: 'Ana Silva',
    age: 28,
    city: 'Lisboa',
    email: 'ana@example.com',
    role: 'Designer UX',
    bio: 'Gosto de criar experiências simples e bonitas.',
    visibility: {
      name: 'public',
      age: 'public',
      city: 'public',
      email: 'private',
      role: 'private',
      bio: 'private'
    }
  },
  {
    id: 2,
    name: 'Carlos Mendes',
    age: 35,
    city: 'Porto',
    email: 'carlos@example.com',
    role: 'Engenheiro de Software',
    bio: 'Amo resolver problemas complexos com código claro.',
    visibility: {
      name: 'public',
      age: 'public',
      city: 'public',
      email: 'private',
      role: 'private',
      bio: 'private'
    }
  }
];

app.get('/api/profiles', (req, res) => {
  res.json(profiles);
});

app.post('/api/profiles', (req, res) => {
  const { name, age, city, email, role, bio, imageData, visibility } = req.body;

  if (!name || !age || !city) {
    return res.status(400).json({ error: 'Nome, idade e cidade são obrigatórios.' });
  }

  const profile = {
    id: Date.now(),
    name,
    age: Number(age),
    city,
    email: email || '',
    role: role || '',
    bio: bio || '',
    imageData: imageData || '',
    visibility: visibility || {
      name: 'public',
      age: 'public',
      city: 'public',
      email: 'private',
      role: 'private',
      bio: 'private'
    }
  };

  profiles.unshift(profile);
  res.status(201).json(profile);
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`Aplicação disponível em http://localhost:${port}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.warn(`Porta ${port} ocupada. A tentar ${port + 1}...`);
      server.close(() => startServer(port + 1));
      return;
    }

    console.error(error);
    process.exit(1);
  });
}

startServer(PORT);
