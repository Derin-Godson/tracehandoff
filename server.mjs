import express from 'express';
import helmet from 'helmet';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {extract} from './extract.mjs';
import {extractLocally} from './local-extract.mjs';

export function createServer({model = process.env.OLLAMA_MODEL, host = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434', request} = {}) {
  const app = express();
  let running = 0;
  app.use(helmet({strictTransportSecurity:false, contentSecurityPolicy:{
    directives:{defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'"],
      connectSrc:["'self'"],objectSrc:["'none'"],frameAncestors:["'none'"],
      baseUri:["'none'"],upgradeInsecureRequests:null}
  }}));
  app.use((_req,res,next) => { res.set('Cache-Control','no-store'); next(); });
  app.get('/api/status', async (_req,res) => {
    let available = false;
    if (model) {
      try {
        const response = await (request || fetch)(new URL('/api/tags',host),{signal:AbortSignal.timeout(2000)});
        const models = response.ok ? (await response.json()).models : [];
        available = models.some(({name}) => name === model || name === model + ':latest');
      } catch { available = false; }
    }
    return res.json({model:Boolean(model),available});
  });
  app.post('/api/extract', express.json({limit:'80kb'}), async (req,res) => {
    if (!req.is('application/json')) return res.status(415).json({error:'Expected JSON.'});
    const notes = req.body?.notes;
    if (typeof notes !== 'string' || !notes.trim() || notes.length > 12000) {
      return res.status(400).json({error:'Enter 1–12,000 characters of meeting notes.'});
    }
    if (running >= 2) return res.status(429).json({error:'Extraction is busy. Try again shortly.'});
    running++;
    try { return res.json(await extract(notes,{model,host,request})); }
    catch {
      const fallback = extractLocally(notes);
      return res.json({...fallback,status:'Ollama did not return usable output. ' + fallback.status});
    }
    finally { running--; }
  });
  app.use(express.static(fileURLToPath(new URL('./public',import.meta.url)), {cacheControl:false,etag:false,lastModified:false}));
  app.use((_req,res) => res.status(404).json({error:'Route not found.'}));
  app.use((error,_req,res,_next) => {
    const code = [400,413,415].includes(error.status) ? error.status : 500;
    return res.status(code).json({error:{400:'Invalid JSON.',413:'Request is too large.',415:'Unsupported request encoding.',500:'Could not process request.'}[code]});
  });
  return app;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4173);
  const bind = process.env.BIND_HOST || '127.0.0.1';
  createServer().listen(port,bind,() => console.log('Tracehandoff at http://' + bind + ':' + port));
}
