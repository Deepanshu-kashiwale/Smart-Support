import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// Resolve the server-only env file explicitly so local startup works from any cwd.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
