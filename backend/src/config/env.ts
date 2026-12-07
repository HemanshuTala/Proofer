import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  JWT_SECRET: z.string().min(8).default('development-only-secret-change-me'),
  DATABASE_URL: z.string().default('file:./dev.db'),
  REDIS_URL: z.string().optional().default(''),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  EMAIL_MODE: z.enum(['DEMO', 'SMTP']).default('DEMO'),
  GROQ_API_KEY: z.string().optional().default(''),
  GROQ_MODEL: z.string().default('openai/gpt-oss-120b'),
  OLLAMA_URL: z.string().default('http://localhost:11434'),
  OLLAMA_MODEL: z.string().default('llama3.2'),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}

export const env = parsed.data
