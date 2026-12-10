import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'doyi.html'));
});

app.get('/money55', (req, res) => {
  res.type('html').sendFile(path.join(__dirname, 'money55'));
});

app.use(express.static(__dirname));

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
