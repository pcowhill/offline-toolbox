#!/usr/bin/env node
// Starts a Vite dev server (hot reload) for PDF Toolbox.
//
//   npm run dev
import { createServer } from 'vite';
import { createAppConfig } from './lib/vite-config.mjs';

const config = await createAppConfig();
const server = await createServer({ ...config, server: { ...config.server, port: 5173 } });
await server.listen();
server.printUrls();
