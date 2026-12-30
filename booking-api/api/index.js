// Vercel entry point: an Express app is already a (req, res) handler, so it runs as one serverless function.
import { createApp } from '../src/app.js';

export default createApp();
