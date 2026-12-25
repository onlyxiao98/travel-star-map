import { MongoClient, ObjectId } from 'mongodb';
let client;
async function collection(env) { if (!env.MONGODB_URI)
    return null; client ??= new MongoClient(env.MONGODB_URI); await client.connect(); return client.db(env.MONGODB_DB || 'travel-star-map').collection('sites'); }
function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }); }
function normalize(doc) { const { _id, ...rest } = doc; return { ...rest, id: String(_id) }; }
export default { async fetch(request, env) { const url = new URL(request.url); if (url.pathname.startsWith('/api/')) {
        try {
            const sites = await collection(env);
            if (!sites)
                return json({ error: 'MONGODB_URI is not configured' }, 503);
            if (request.method === 'GET' && url.pathname === '/api/sites')
                return json((await sites.find({}).sort({ visitedAt: -1 }).toArray()).map(normalize));
            if (request.method === 'POST' && url.pathname === '/api/sites') {
                const body = await request.json();
                const now = new Date().toISOString();
                const doc = { title: body.title, location: body.location, description: body.description, visitedAt: body.visitedAt, photos: body.photos, createdAt: now, updatedAt: now };
                const result = await sites.insertOne(doc);
                return json(normalize({ ...doc, _id: result.insertedId }), 201);
            }
            const match = url.pathname.match(/^\/api\/sites\/([^/]+)$/);
            if (!match)
                return json({ error: 'Not found' }, 404);
            const id = new ObjectId(match[1]);
            if (request.method === 'PUT') {
                const body = await request.json();
                const update = { title: body.title, location: body.location, description: body.description, visitedAt: body.visitedAt, photos: body.photos, updatedAt: new Date().toISOString() };
                await sites.updateOne({ _id: id }, { $set: update });
                return json(normalize({ ...update, _id: id }));
            }
            if (request.method === 'DELETE') {
                await sites.deleteOne({ _id: id });
                return json({ ok: true });
            }
            return json({ error: 'Method not allowed' }, 405);
        }
        catch (error) {
            return json({ error: error instanceof Error ? error.message : 'Server error' }, 500);
        }
    } return env.ASSETS.fetch(request); } };
