import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '25mb' }));

// Return clean JSON error if payload exceeds limit or JSON is malformed
app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
    res.status(413).json({
      error: 'Los archivos adjuntos superan el límite de 25 MB por solicitud. Reduce el tamaño o envía menos archivos.',
    });
    return;
  }
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: 'Formato JSON inválido en la solicitud.' });
    return;
  }
  next(err);
});

const DEFAULT_FREE_MODEL = 'gemini-3.1-flash-lite';
const ALLOWED_MODELS = new Set([
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
]);

function resolveFreeModel(requested: unknown): string {
  if (typeof requested === 'string' && ALLOWED_MODELS.has(requested)) {
    return requested;
  }
  return DEFAULT_FREE_MODEL;
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'No se encontró GEMINI_API_KEY en el entorno del servidor. Verifica Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function resolveThinkingLevel(model: string, requested?: string): ThinkingLevel | undefined {
  if (!requested) return ThinkingLevel.LOW;
  const normalized = requested.toUpperCase();
  if (normalized === 'XHIGH') {
    if (model === 'gemini-4-hydrogen') {
      return ThinkingLevel.XHIGH;
    }
    return ThinkingLevel.HIGH;
  }
  if (normalized === 'HIGH') return ThinkingLevel.HIGH;
  if (normalized === 'MEDIUM') return ThinkingLevel.MEDIUM;
  if (normalized === 'LOW') return ThinkingLevel.LOW;
  return ThinkingLevel.LOW;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message:
        'La clave de API actual no tiene permisos o no es válida para esta operación. Revisa Settings > Secrets en AI Studio.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Límite de cuota gratuito alcanzado temporalmente. Espera unos segundos e inténtalo de nuevo con Gemini 3.1 Flash-Lite.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'El modelo seleccionado no está disponible. Usa Gemini 3.1 Flash-Lite o Gemini 4 Hydrogen.',
    };
  }
  if (lower.includes('abort') || lower.includes('timeout')) {
    return {
      status: 504,
      message: 'La respuesta de Gemini tardó demasiado y se agotó el tiempo de espera. Intenta una pregunta más breve o usa Gemini 3.1 Flash-Lite.',
    };
  }
  return {
    status: 500,
    message: raw || 'Error inesperado al consultar la API de Gemini.',
  };
}

interface IncomingAttachment {
  name: string;
  mimeType: string;
  kind: 'image' | 'video' | 'text';
  data: string;
}

interface IncomingHistoryItem {
  role: 'user' | 'model';
  text: string;
  attachments?: IncomingAttachment[];
}

function buildPartsFromTurn(text: string, attachments?: IncomingAttachment[]) {
  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (Array.isArray(attachments)) {
    for (const att of attachments.slice(0, 6)) {
      if (
        (att.kind === 'image' || att.kind === 'video') &&
        att.data &&
        (att.mimeType?.startsWith('image/') || att.mimeType?.startsWith('video/'))
      ) {
        const cleanBase64 = att.data.includes(',') ? att.data.split(',')[1] : att.data;
        if (cleanBase64 && cleanBase64.length > 0) {
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: cleanBase64,
            },
          });
        }
      } else if (att.kind === 'text' && typeof att.data === 'string') {
        parts.push({
          text: `Archivo adjunto (${att.name}):\n\`\`\`\n${att.data.slice(0, 120000)}\n\`\`\``,
        });
      }
    }
  }

  if (text && text.trim().length > 0) {
    parts.push({ text: text.trim() });
  }

  return parts;
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    configured: Boolean(process.env.GEMINI_API_KEY),
    service: 'scaner-muse-api',
    defaultModel: DEFAULT_FREE_MODEL,
    freeModels: Array.from(ALLOWED_MODELS),
  });
});

app.get('/api/github/repo', async (req: Request, res: Response) => {
  const owner = typeof req.query.owner === 'string' ? req.query.owner.trim() : '';
  const repo = typeof req.query.repo === 'string' ? req.query.repo.trim() : '';

  const ownerValid = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/.test(owner);
  const repoValid = /^[a-zA-Z0-9._-]{1,100}$/.test(repo) && !repo.includes('..');

  if (!ownerValid || !repoValid) {
    res.status(400).json({
      error: 'Proporciona un propietario y repositorio válidos (ej. skner18-code y MSNcorreodigital).',
    });
    return;
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ScanerMuse-Studio',
  };

  try {
    const repoUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const repoRes = await fetch(repoUrl, { headers });

    if (repoRes.status === 404) {
      res.status(404).json({
        error: `No se encontró el repositorio público ${owner}/${repo} (puede ser privado o no existir).`,
      });
      return;
    }
    if (!repoRes.ok) {
      res.status(repoRes.status).json({
        error: `GitHub devolvió el estado ${repoRes.status} al consultar ${owner}/${repo}.`,
      });
      return;
    }

    const repoData = (await repoRes.json()) as {
      full_name: string;
      description: string | null;
      default_branch: string;
      private: boolean;
      html_url: string;
      updated_at: string;
    };

    const branch = repoData.default_branch || 'main';
    const [commitsRes, contentsRes] = await Promise.all([
      fetch(`${repoUrl}/commits?sha=${encodeURIComponent(branch)}&per_page=1`, { headers }),
      fetch(`${repoUrl}/contents?ref=${encodeURIComponent(branch)}`, { headers }),
    ]);

    let latestCommit:
      | { sha: string; message: string; date: string; author: string }
      | undefined;

    if (commitsRes.ok) {
      const commits = (await commitsRes.json()) as Array<{
        sha: string;
        commit: {
          message: string;
          author: { name: string; date: string };
        };
      }>;
      if (Array.isArray(commits) && commits[0]) {
        latestCommit = {
          sha: commits[0].sha.slice(0, 7),
          message: commits[0].commit.message.split('\n')[0],
          date: commits[0].commit.author.date,
          author: commits[0].commit.author.name,
        };
      }
    }

    let rootFiles: Array<{ name: string; type: 'file' | 'dir'; size: number }> = [];
    if (contentsRes.ok) {
      const contents = (await contentsRes.json()) as Array<{
        name: string;
        type: string;
        size: number;
      }>;
      if (Array.isArray(contents)) {
        rootFiles = contents.slice(0, 30).map((item) => ({
          name: item.name,
          type: item.type === 'dir' ? 'dir' : 'file',
          size: item.size || 0,
        }));
      }
    }

    res.json({
      fullName: repoData.full_name,
      description: repoData.description || 'Sin descripción en GitHub.',
      defaultBranch: branch,
      private: repoData.private,
      htmlUrl: repoData.html_url,
      updatedAt: repoData.updated_at,
      latestCommit,
      rootFiles,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'No se pudo consultar la API pública de GitHub.',
    });
  }
});

app.post('/api/chat', async (req: Request, res: Response) => {
  const {
    model = DEFAULT_FREE_MODEL,
    thinkingLevel = 'LOW',
    systemInstruction,
    history = [],
    message = '',
    attachments = [],
    useSearch = false,
  } = req.body ?? {};

  const targetModel = resolveFreeModel(model);

  if (
    (typeof message !== 'string' || message.trim().length === 0) &&
    (!Array.isArray(attachments) || attachments.length === 0)
  ) {
    res.status(400).json({ error: 'Escribe un mensaje o adjunta un archivo para continuar.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let ended = false;
  const sendEvent = (event: string, payload: unknown) => {
    if (ended || res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  // Keep proxy connections alive while waiting on upstream model
  const keepalive = setInterval(() => {
    if (!ended && !res.writableEnded) {
      res.write(': keepalive\n\n');
    }
  }, 10000);

  const timeoutController = new AbortController();
  const timeoutTimer = setTimeout(() => {
    timeoutController.abort(new Error('timeout'));
  }, 55000);

  res.on('close', () => {
    if (!res.writableEnded) {
      ended = true;
      clearInterval(keepalive);
      clearTimeout(timeoutTimer);
      timeoutController.abort();
    }
  });

  try {
    const ai = createGeminiClient();

    const contents: Array<{ role: 'user' | 'model'; parts: ReturnType<typeof buildPartsFromTurn> }> = [];

    if (Array.isArray(history)) {
      for (const item of history.slice(-24) as IncomingHistoryItem[]) {
        if (item.role !== 'user' && item.role !== 'model') continue;
        const parts = buildPartsFromTurn(item.text || '', item.attachments);
        if (parts.length > 0) {
          contents.push({ role: item.role, parts });
        }
      }
    }

    const currentParts = buildPartsFromTurn(message, attachments);
    if (currentParts.length === 0) {
      sendEvent('error', { error: 'No se pudo procesar el contenido del mensaje o los adjuntos.', status: 400 });
      clearInterval(keepalive);
      clearTimeout(timeoutTimer);
      res.end();
      return;
    }
    contents.push({ role: 'user', parts: currentParts });

    const resolvedLevel = resolveThinkingLevel(targetModel, thinkingLevel);

    const config: Record<string, unknown> = {
      abortSignal: timeoutController.signal,
    };
    if (typeof systemInstruction === 'string' && systemInstruction.trim().length > 0) {
      config.systemInstruction = systemInstruction.trim().slice(0, 8000);
    }
    if (resolvedLevel) {
      config.thinkingConfig = { thinkingLevel: resolvedLevel };
    }
    if (useSearch === true) {
      config.tools = [{ googleSearch: {} }];
    }

    const stream = await ai.models.generateContentStream({
      model: targetModel,
      contents,
      config,
    });

    const collectedSources: Array<{ title: string; uri: string }> = [];
    const seenUris = new Set<string>();
    let usageMetadata: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    } | null = null;

    for await (const chunk of stream) {
      if (ended) break;
      if (chunk.text) {
        sendEvent('chunk', { text: chunk.text });
      }
      const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (Array.isArray(chunks)) {
        for (const c of chunks) {
          const uri = c.web?.uri;
          const title = c.web?.title || uri;
          if (uri && !seenUris.has(uri)) {
            seenUris.add(uri);
            collectedSources.push({ title: title || uri, uri });
          }
        }
      }
      if (chunk.usageMetadata) {
        usageMetadata = chunk.usageMetadata;
      }
    }

    sendEvent('done', {
      model: targetModel,
      sources: collectedSources,
      usage: usageMetadata
        ? {
            promptTokens: usageMetadata.promptTokenCount,
            outputTokens: usageMetadata.candidatesTokenCount,
            totalTokens: usageMetadata.totalTokenCount,
          }
        : undefined,
    });
  } catch (err) {
    if (!ended) {
      const formatted = formatGeminiError(err);
      sendEvent('error', { error: formatted.message, status: formatted.status });
    }
  } finally {
    clearInterval(keepalive);
    clearTimeout(timeoutTimer);
    if (!res.writableEnded) {
      res.end();
    }
  }
});

app.post('/api/refactor', async (req: Request, res: Response) => {
  const {
    fileName = 'archivo.ts',
    content = '',
    mode = 'clean',
    instructions = '',
    model = DEFAULT_FREE_MODEL,
  } = req.body ?? {};

  if (typeof content !== 'string' || content.trim().length === 0) {
    res.status(400).json({ error: 'Pega o carga el contenido del archivo que deseas limpiar.' });
    return;
  }

  const targetModel = resolveFreeModel(model);

  const modeDirectives: Record<string, string> = {
    clean: 'Limpia el archivo, elimina código muerto o redundante, ordena importaciones y mejora la legibilidad manteniendo la funcionalidad intacta.',
    audit: 'Realiza una auditoría arquitectónica y de seguridad básica (sin claves en cliente, validación de entradas, manejo de errores) y entrega la versión corregida.',
    types: 'Fortalece el tipado estricto de TypeScript, elimina tipos implícitos o any innecesarios y documenta las interfaces clave.',
    performance: 'Optimiza el rendimiento, reduce re-renderizados o cálculos innecesarios y estructura el código de forma modular.',
  };

  const directive = modeDirectives[String(mode)] || modeDirectives.clean;

  const timeoutController = new AbortController();
  const timeoutTimer = setTimeout(() => timeoutController.abort(new Error('timeout')), 50000);

  try {
    const ai = createGeminiClient();

    const prompt = [
      `Archivo de entrada: ${String(fileName).slice(0, 200)}`,
      `Objetivo principal: ${directive}`,
      instructions ? `Indicaciones adicionales: ${String(instructions).slice(0, 2000)}` : '',
      'Código fuente:',
      '```',
      content.slice(0, 150000),
      '```',
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await ai.models.generateContent({
      model: targetModel,
      contents: prompt,
      config: {
        abortSignal: timeoutController.signal,
        systemInstruction:
          'Eres un asistente Gemini experto en arquitectura TypeScript, React y Node.js. Responde estrictamente en JSON según el esquema solicitado y en español para los textos explicativos.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'Resumen claro de la arquitectura resultante en español.',
            },
            suggestedFileName: {
              type: Type.STRING,
              description: 'Nombre de archivo sugerido para guardar el resultado limpio.',
            },
            issuesFound: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Lista breve de problemas o desorden detectados en el archivo original.',
            },
            improvements: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Lista concreta de mejoras aplicadas en la versión limpia.',
            },
            cleanCode: {
              type: Type.STRING,
              description: 'Código completo refactorizado, limpio y listo para usar.',
            },
          },
          required: ['summary', 'suggestedFileName', 'issuesFound', 'improvements', 'cleanCode'],
        },
      },
    });

    const jsonText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(jsonText);
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  } finally {
    clearTimeout(timeoutTimer);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Scaner Muse escuchando en http://0.0.0.0:${PORT}`);
  });
}

startServer();
