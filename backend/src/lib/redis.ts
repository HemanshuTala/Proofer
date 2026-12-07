import Redis from 'ioredis'
import { env } from '../config/env'

let redisClient: Redis | null = null
let redisAvailable = false

export async function initRedis(): Promise<boolean> {
  if (!env.REDIS_URL) {
    return false
  }

  try {
    const client = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      lazyConnect: true,
      connectTimeout: 2500,
      retryStrategy: (times) => (times > 2 ? null : Math.min(times * 300, 1000)),
    })

    client.on('error', () => {
      redisAvailable = false
    })

    await client.connect()
    await client.ping()
    redisClient = client
    redisAvailable = true
    console.log('Redis connected:', env.REDIS_URL)
    return true
  } catch {
    redisClient = null
    redisAvailable = false
    console.log('Redis unavailable — using in-memory queue fallback')
    return false
  }
}

export function getRedisClient(): Redis | null {
  return redisAvailable ? redisClient : null
}

export function isRedisConnected(): boolean {
  return redisAvailable
}
