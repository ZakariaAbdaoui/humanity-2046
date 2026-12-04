import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

function accountId(secret) {
  return createHash('sha256').update('humanity-2046/visitor/v1:' + secret).digest('hex').slice(0, 32)
}

// The public visitor ID commits to a random secret. Possession authenticates
// that identity on another device without an account database.
export default function visitorLogin(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  function reply(status, body) {
    res.statusCode = status
    res.end(JSON.stringify(body))
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return reply(405, { error: 'Méthode non autorisée.' })
  }
  if (req.headers['x-visitor-action'] === 'create') {
    const secret = randomBytes(32).toString('base64url')
    const id = accountId(secret)
    return reply(201, { userId: 'v_' + id, key: id + '.' + secret })
  }
  const match = /^Bearer ([a-f0-9]{32})\.([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization ?? '')
  if (!match || !timingSafeEqual(Buffer.from(match[1]), Buffer.from(accountId(match[2])))) {
    return reply(401, { error: 'Clé de visiteur invalide.' })
  }
  return reply(200, { userId: 'v_' + match[1] })
}
