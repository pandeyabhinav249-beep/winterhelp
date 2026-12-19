import { DynamoDBClient, CreateTableCommand, ListTablesCommand } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, PutCommand, GetCommand, ScanCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const endpoint = process.env.DDB_ENDPOINT || undefined
const client = new DynamoDBClient({
  region: 'ap-south-1',
  ...(endpoint && { endpoint, credentials: { accessKeyId: 'local', secretAccessKey: 'local' } }),
})
const db = DynamoDBDocumentClient.from(client)

const TABLES = ['users', 'wishes', 'donations', 'requests']
const name = (t) => 'winterhelp_' + t
const hash = (pw, salt = randomBytes(16).toString('hex')) => salt + ':' + scryptSync(pw, salt, 32).toString('hex')
const check = (pw, stored) => {
  const [salt, h] = stored.split(':')
  return timingSafeEqual(scryptSync(pw, salt, 32), Buffer.from(h, 'hex'))
}
const safe = ({ password, ...rest }) => rest

const H = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
}
const send = (code, body) => ({ statusCode: code, headers: H, body: JSON.stringify(body) })

let ready = false
async function ensureTables() {
  if (ready) return
  const { TableNames = [] } = await client.send(new ListTablesCommand({}))
  for (const t of TABLES) {
    if (!TableNames.includes(name(t))) {
      await client.send(new CreateTableCommand({
        TableName: name(t),
        AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
        KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
        BillingMode: 'PAY_PER_REQUEST',
      }))
    }
  }
  const admin = await db.send(new GetCommand({ TableName: name('users'), Key: { id: 'admin1' } }))
  if (!admin.Item) {
    await db.send(new PutCommand({
      TableName: name('users'),
      Item: { id: 'admin1', name: 'Admin', email: 'admin@winterhelp.com', role: 'admin', password: hash('admin123') },
    }))
  }
  ready = true
}

async function all(t) {
  const out = []
  let key
  do {
    const r = await db.send(new ScanCommand({ TableName: name(t), ExclusiveStartKey: key }))
    out.push(...(r.Items || []))
    key = r.LastEvaluatedKey
  } while (key)
  return out
}

export const handler = async (event) => {
  try {
    if (event.httpMethod === 'OPTIONS') return send(200, {})
    await ensureTables()
    const parts = event.path.split('/').filter(Boolean)
    const body = event.body ? JSON.parse(event.body) : {}
    const m = event.httpMethod

    if (m === 'GET' && parts[0] === 'health') return send(200, { ok: true })

    if (m === 'POST' && parts[0] === 'register') {
      const users = await all('users')
      if (users.find((u) => u.email === body.email)) return send(400, { message: 'Email already registered' })
      if (!['donor', 'ngo', 'volunteer'].includes(body.role)) return send(400, { message: 'Invalid role' })
      const user = { id: randomBytes(4).toString('hex'), name: body.name, email: body.email, role: body.role, password: hash(body.password) }
      await db.send(new PutCommand({ TableName: name('users'), Item: user }))
      return send(200, safe(user))
    }

    if (m === 'POST' && parts[0] === 'login') {
      const users = await all('users')
      const u = users.find((x) => x.email === body.email)
      if (!u || !check(body.password, u.password)) return send(401, { message: 'Wrong email or password' })
      return send(200, safe(u))
    }

    if (parts[0] === 'items' && TABLES.includes(parts[1])) {
      const t = parts[1]
      const id = parts[2]
      if (m === 'GET') {
        const rows = await all(t)
        return send(200, t === 'users' ? rows.map(safe) : rows)
      }
      if (m === 'POST' && t !== 'users') {
        const item = { id: randomBytes(4).toString('hex'), createdAt: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }), ...body }
        await db.send(new PutCommand({ TableName: name(t), Item: item }))
        return send(200, item)
      }
      if (m === 'PUT' && t !== 'users' && id) {
        const cur = await db.send(new GetCommand({ TableName: name(t), Key: { id } }))
        if (!cur.Item) return send(404, { message: 'Not found' })
        const item = { ...cur.Item, ...body, id }
        await db.send(new PutCommand({ TableName: name(t), Item: item }))
        return send(200, item)
      }
      if (m === 'DELETE' && id) {
        await db.send(new DeleteCommand({ TableName: name(t), Key: { id } }))
        return send(200, { deleted: true })
      }
    }

    return send(404, { message: 'Route not found' })
  } catch (e) {
    console.error(e)
    return send(500, { message: e.message })
  }
}