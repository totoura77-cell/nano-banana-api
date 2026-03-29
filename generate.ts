const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const MODELS: Record<string, string> = {
  flash: "gemini-2.0-flash-preview-image-generation",
  nb2: "gemini-2.0-flash-preview-image-generation",
  pro: "gemini-2.5-pro-preview-05-06",
  "nb-pro": "gemini-2.5-pro-preview-05-06",
};

const SIZES: Record<string, { width: number; height: number }> = {
  "512": { width: 512, height: 512 },
  "1K": { width: 1024, height: 1024 },
  "2K": { width: 2048, height: 2048 },
  "4K": { width: 4096, height: 4096 },
};

const ASPECT_RATIOS: Record<string, { w: number; h: number }> = {
  "1:1": { w: 1, h: 1 },
  "16:9": { w: 16, h: 9 },
  "9:16": { w: 9, h: 16 },
  "4:3": { w: 4, h: 3 },
  "3:4": { w: 3, h: 4 },
  "3:2": { w: 3, h: 2 },
  "2:3": { w: 2, h: 3 },
  "4:5": { w: 4, h: 5 },
  "5:4": { w: 5, h: 4 },
  "21:9": { w: 21, h: 9 },
};

function resolveModel(alias?: string): string {
  if (!alias) return MODELS.flash;
  return MODELS[alias] ?? alias;
}

function resolveDimensions(size?: string, aspect?: string): { width: number; height: number } {
  const baseSize = SIZES[size ?? "1K"] ?? SIZES["1K"];
  if (!aspect || !ASPECT_RATIOS[aspect]) return baseSize;

  const { w, h } = ASPECT_RATIOS[aspect];
  const base = baseSize.width;
  const ratio = w / h;

  if (ratio >= 1) {
    return { width: base, height: Math.round(base / ratio) };
  } else {
    return { width: Math.round(base * ratio), height: base };
  }
}

export interface GenerateOptions {
  prompt: string;
  size?: string;   // "512" | "1K" | "2K" | "4K"
  aspect?: string; // "16:9" | "9:16" | etc.
  model?: string;  // "flash" | "pro" | model ID
  refs?: string[]; // base64 encoded reference images (data URLs)
}

export interface GenerateResult {
  success: boolean;
  imageBase64?: string;  // base64 PNG
  mimeType?: string;
  dimensions?: { width: number; height: number };
  model?: string;
  error?: string;
}

export async function generateImage(opts: GenerateOptions): Promise<GenerateResult> {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }

  const modelId = resolveModel(opts.model);
  const dimensions = resolveDimensions(opts.size, opts.aspect);

  // Build prompt with size hints
  const fullPrompt = `${opts.prompt}. Image dimensions: ${dimensions.width}x${dimensions.height} pixels.`;

  // Build content parts
  const parts: any[] = [{ text: fullPrompt }];

  // Add reference images if provided
  if (opts.refs && opts.refs.length > 0) {
    for (const ref of opts.refs) {
      // Accept data URL or raw base64
      if (ref.startsWith("data:")) {
        const [meta, data] = ref.split(",");
        const mimeType = meta.replace("data:", "").replace(";base64", "");
        parts.push({
          inlineData: { mimeType, data },
        });
      } else {
        parts.push({
          inlineData: { mimeType: "image/png", data: ref },
        });
      }
    }
  }

  const requestBody = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      responseModalities: ["IMAGE", "TEXT"],
      responseMimeType: "image/png",
    },
  };

  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${GEMINI_API_KEY}`;

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${errText}`);
  }

  const data = await response.json();

  // Extract image from response
  const candidates = data.candidates ?? [];
  for (const candidate of candidates) {
    const parts = candidate.content?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.mimeType?.startsWith("image/")) {
        return {
          success: true,
          imageBase64: part.inlineData.data,
          mimeType: part.inlineData.mimeType,
          dimensions,
          model: modelId,
        };
      }
    }
  }

  throw new Error("No image returned from Gemini API");
}
