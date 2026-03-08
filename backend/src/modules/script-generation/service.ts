import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { getPrisma } from '../../config/database';
import { getGenAI, apiConfig } from '../../config/apis';
import { VIDEO_LENGTHS, LANGUAGES } from '../../config/constants';
import { estimateWordCount } from '../../utils/helpers';
import { NotFoundError, ValidationError, ExternalServiceError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import { scriptOutputSchema, UpdateScriptInput, ScriptOutput } from './types';

// JSON Schema for Gemini structured output (mirrors scriptOutputSchema)
const SCRIPT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'SEO-optimized YouTube video title, catchy and under 100 characters' },
    description: { type: 'string', description: 'YouTube video description, 2-3 paragraphs with keywords' },
    tags: { type: 'array', items: { type: 'string' }, description: '10-15 relevant YouTube SEO tags' },
    sections: {
      type: 'array',
      description: 'Ordered list of script sections from intro to outro',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Section heading' },
          content: { type: 'string', description: 'Full narration script for this section' },
          durationSeconds: { type: 'number', description: 'Estimated spoken duration in seconds' },
        },
        required: ['title', 'content', 'durationSeconds'],
      },
    },
  },
  required: ['title', 'description', 'tags', 'sections'],
} as const;

// ── Script Generation ──

export async function generateScript(videoId: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: { script: true },
  });

  if (!video) throw new NotFoundError('Video');
  if (video.status !== 'PLANNING') {
    throw new ValidationError('Video must be in PLANNING status to generate a script');
  }
  if (video.script) {
    throw new ValidationError('Script already exists. Use regenerate to replace it');
  }

  return createScriptFromVideo(video);
}

export async function regenerateScript(videoId: string) {
  const prisma = getPrisma();

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: { script: true },
  });

  if (!video) throw new NotFoundError('Video');
  if (video.status !== 'PLANNING' && video.status !== 'SCRIPTING') {
    throw new ValidationError('Video must be in PLANNING or SCRIPTING status to regenerate');
  }

  // Delete existing script + reset status in one transaction
  if (video.script) {
    await prisma.$transaction([
      prisma.script.delete({ where: { id: video.script.id } }),
      prisma.video.update({ where: { id: videoId }, data: { status: 'PLANNING' } }),
    ]);
  }

  return createScriptFromVideo(video);
}

// Shared: build prompt, call Gemini, save script + update video
async function createScriptFromVideo(video: {
  id: string;
  niche: string;
  topic: string | null;
  length: string;
  language: string;
  keywords: string[];
  targetAudience: string | null;
}) {
  const prisma = getPrisma();

  const lengthConfig = VIDEO_LENGTHS[video.length as keyof typeof VIDEO_LENGTHS];
  const targetMinutes = (lengthConfig.min + lengthConfig.max) / 2;
  const lang = LANGUAGES[video.language as keyof typeof LANGUAGES] ?? LANGUAGES.en;

  const prompt = buildPrompt({
    niche: video.niche,
    topic: video.topic,
    language: lang.label,
    targetMinutes,
    targetWords: estimateWordCount(targetMinutes),
    keywords: video.keywords,
    targetAudience: video.targetAudience,
  });

  const output = await callGemini(prompt);

  const fullContent = output.sections.map((s) => s.content).join('\n\n');
  const wordCount = fullContent.split(/\s+/).filter(Boolean).length;
  const totalDuration = output.sections.reduce((sum, s) => sum + s.durationSeconds, 0);

  const [script] = await prisma.$transaction([
    prisma.script.create({
      data: {
        videoId: video.id,
        content: fullContent,
        sections: output.sections,
        wordCount,
        estimatedDuration: totalDuration,
      },
    }),
    prisma.video.update({
      where: { id: video.id },
      data: {
        status: 'SCRIPTING',
        title: output.title,
        description: output.description,
        tags: output.tags,
      },
    }),
  ]);

  return script;
}

// ── Read / Update ──

export async function getScript(videoId: string) {
  const prisma = getPrisma();

  const script = await prisma.script.findUnique({ where: { videoId } });
  if (!script) throw new NotFoundError('Script');

  return script;
}

export async function updateScript(videoId: string, input: UpdateScriptInput) {
  const prisma = getPrisma();

  const data: Record<string, unknown> = {};
  if (input.sections) {
    data.sections = input.sections;
    data.estimatedDuration = input.sections.reduce((sum, s) => sum + s.durationSeconds, 0);
  }
  if (input.content) {
    data.content = input.content;
    data.wordCount = input.content.split(/\s+/).filter(Boolean).length;
  }

  try {
    return await prisma.script.update({ where: { videoId }, data });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new NotFoundError('Script');
    }
    throw error;
  }
}

// ── Gemini Integration ──

async function callGemini(prompt: string): Promise<ScriptOutput> {
  const ai = getGenAI();

  try {
    const response = await ai.models.generateContent({
      model: apiConfig.gemini.model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: SCRIPT_JSON_SCHEMA as Record<string, unknown>,
        temperature: 2.0,
        topP: 0.99,
        presencePenalty: 1.5,
        frequencyPenalty: 1.0,
      },
    });

    if (!response.text) {
      throw new Error('Empty response from Gemini');
    }

    return scriptOutputSchema.parse(JSON.parse(response.text));
  } catch (error) {
    if (error instanceof ExternalServiceError) throw error;
    if (error instanceof SyntaxError) {
      throw new ExternalServiceError('Gemini', 'Invalid JSON response');
    }

    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Gemini API error', { error: message });
    throw new ExternalServiceError('Gemini', message);
  }
}

// ── Prompt Builder ──

const CREATIVE_ANGLES = [
  'Use a storytelling approach — open with a personal anecdote or fictional scenario',
  'Start with a shocking statistic or counterintuitive fact that challenges assumptions',
  'Use a debate-style format — present opposing viewpoints before revealing your take',
  'Frame the content as a journey or adventure the viewer goes on',
  'Open with a bold controversial statement to grab attention immediately',
  'Use a mystery/reveal structure — tease the answer and build suspense throughout',
  'Take an educational "myth-busting" approach — debunk common misconceptions',
  'Use humor and wit — keep the tone light and entertaining throughout',
  'Frame everything as a "what if" thought experiment',
  'Use a countdown or ranking format with unexpected ordering',
  'Start with the conclusion and work backwards explaining how we got there',
  'Use an interview/Q&A format where you answer viewer questions',
  'Take a "behind the scenes" approach — reveal insider knowledge',
  'Use analogies and metaphors from a completely unrelated field',
  'Frame the content as urgent breaking news the viewer needs to know now',
  'Use a compare-and-contrast format between two surprising alternatives',
  'Take a historical perspective — show how this topic evolved over time',
  'Use a problem-solution structure with multiple unexpected solutions',
  'Frame it as a challenge or experiment you are conducting live',
  'Use a "day in the life" narrative style to explain the topic',
];

const TONE_MODIFIERS = [
  'enthusiastic and high-energy',
  'calm and thoughtful',
  'witty and sarcastic',
  'inspiring and motivational',
  'casual and laid-back',
  'dramatic and intense',
  'friendly and conversational',
  'analytical and data-driven',
  'playful and humorous',
  'authoritative and confident',
];

interface PromptParams {
  niche: string;
  topic: string | null;
  language: string;
  targetMinutes: number;
  targetWords: number;
  keywords: string[];
  targetAudience: string | null;
}

function buildPrompt(p: PromptParams): string {
  const angle = CREATIVE_ANGLES[Math.floor(Math.random() * CREATIVE_ANGLES.length)];
  const tone = TONE_MODIFIERS[Math.floor(Math.random() * TONE_MODIFIERS.length)];
  const seed = crypto.randomUUID();

  const lines = [
    'You are a professional YouTube scriptwriter with a unique creative voice.',
    'Write a COMPLETELY ORIGINAL video script that has never been written before.',
    '',
    `Generation seed: ${seed}`,
    `Creative direction: ${angle}`,
    `Tone: ${tone}`,
    '',
    `Niche: ${p.niche}`,
    p.topic ? `Topic: ${p.topic}` : null,
    `Target Duration: ${p.targetMinutes} minutes (~${p.targetWords} words)`,
    `Language: ${p.language}`,
    p.targetAudience ? `Target Audience: ${p.targetAudience}` : null,
    p.keywords.length > 0 ? `Keywords to incorporate: ${p.keywords.join(', ')}` : null,
    '',
    'Script requirements:',
    `- Write the entire script in ${p.language}`,
    '- Follow the creative direction and tone specified above closely',
    '- Use a completely unique angle — never repeat generic patterns',
    '- Open with a compelling hook in the first 30 seconds',
    '- Structure: intro → main content sections → conclusion with CTA',
    `- Aim for approximately ${p.targetWords} words total`,
    '- Each section needs a descriptive title and complete narration text',
    '- Every generation must be radically different even for the same topic',
    '',
    'CRITICAL — this script is read aloud by TTS. Write for the HUMAN EAR, not the eye:',
    '- PURE NARRATION TEXT ONLY — no markdown, backticks, asterisks, hashtags, bullet points, or formatting',
    '- No stage directions, speaker labels, or annotations like [pause], (laughs), etc.',
    '- Write exactly as a real person talks to a friend — casual, emotional, alive',
    '- Mix sentence lengths dramatically: some very short. Some longer, flowing ones that build tension and pull the listener along.',
    '- Use rhetorical questions to create engagement. Why? Because they make the listener think.',
    '- Use ellipsis for dramatic pauses... then hit them with the punchline',
    '- Use exclamations naturally for genuine excitement!',
    '- Use repetition for emphasis. Not random repetition. Strategic repetition.',
    '- Use contrast and surprise: "Everyone says X. They are completely wrong."',
    '- Start some sentences with "And", "But", "So", "Look", "Here is the thing" — like real speech',
    '- Use specific numbers, names, and details instead of vague statements — specificity creates believability',
    '- Write with rhythm — read each sentence in your head and feel the flow',
    '- Vary emotional energy: calm reflection, then rising excitement, then a quiet moment, then a powerful conclusion',
    '',
    'Also generate:',
    '- An SEO-optimized video title (catchy, click-worthy, under 100 characters)',
    '- A YouTube description (2-3 paragraphs, include keywords naturally)',
    '- 10-15 relevant tags for YouTube SEO',
  ];

  return lines.filter(Boolean).join('\n');
}
