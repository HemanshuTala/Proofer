import { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'

export type AuthedRequest = Request & { userId?: string }

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: '7d' })
}

export function auth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' })
  }
  try {
    req.userId = (jwt.verify(header.slice(7), env.JWT_SECRET) as { sub: string }).sub
    next()
  } catch {
    res.status(401).json({ message: 'Invalid or expired session' })
  }
}
