import { MongoClient, ObjectId } from 'mongodb';
function configuredUri(env) {
    const uri = env.MONGODB_URI?.trim();
    if (!uri)
        return null;
    if (uri.includes('@cluster.mongodb.net') || uri.includes('@your-cluster.mongodb.net') || uri.includes('username:password') || uri.includes('your-username:your-password'))
        return null;
    return uri;
}
function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        }
    });
}
function normalize(doc) {
    const { _id, ...rest } = doc;
    return { ...rest, id: String(_id) };
}
function validateBody(body) {
    if (!body || typeof body !== 'object')
        return '请求数据无效';
    if (typeof body.title !== 'string' || !body.title.trim())
        return '标题不能为空';
    if (typeof body.location !== 'string' || !body.location.trim())
        return '地点不能为空';
    if (typeof body.visitedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.visitedAt))
        return '日期格式必须为 YYYY-MM-DD';
    if (!Array.isArray(body.photos) || body.photos.length < 1 || body.photos.length > 10 || body.photos.some((photo) => typeof photo !== 'string' || !photo))
        return '照片数量必须为 1-10 张';
    return null;
}
function siteFields(body) {
    return {
        title: body.title.trim(),
        location: body.location.trim(),
        description: typeof body.description === 'string' ? body.description : '',
        visitedAt: body.visitedAt,
        photos: body.photos
    };
}
export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (!url.pathname.startsWith('/api/'))
            return env.ASSETS.fetch(request);
        if (request.method === 'OPTIONS')
            return json({ ok: true });
        const isCollectionRoute = url.pathname === '/api/sites';
        const idMatch = url.pathname.match(/^\/api\/sites\/([^/]+)$/);
        if (!isCollectionRoute && !idMatch)
            return json({ error: 'Not found' }, 404);
        if (isCollectionRoute && request.method !== 'GET' && request.method !== 'POST')
            return json({ error: 'Method not allowed' }, 405);
        if (idMatch && request.method !== 'PUT' && request.method !== 'DELETE')
            return json({ error: 'Method not allowed' }, 405);
        if (idMatch && !ObjectId.isValid(idMatch[1]))
            return json({ error: '站点 ID 无效' }, 400);
        let body;
        if (request.method === 'POST' || request.method === 'PUT') {
            try {
                body = await request.json();
            }
            catch {
                return json({ error: '请求 JSON 无效' }, 400);
            }
            const validationError = validateBody(body);
            if (validationError)
                return json({ error: validationError }, 400);
        }
        const uri = configuredUri(env);
        if (!uri)
            return json({ error: 'MONGODB_URI is missing or still uses the example placeholder' }, 503);
        let client;
        try {
            client = new MongoClient(uri);
            await client.connect();
            const sites = client.db(env.MONGODB_DB || 'travel-star-map').collection('sites');
            if (isCollectionRoute) {
                if (request.method === 'GET') {
                    const docs = await sites.find({}).sort({ visitedAt: -1, createdAt: -1 }).toArray();
                    return json(docs.map(normalize));
                }
                if (request.method === 'POST') {
                    const now = new Date().toISOString();
                    const doc = { ...siteFields(body), createdAt: now, updatedAt: now };
                    const result = await sites.insertOne(doc);
                    return json(normalize({ ...doc, _id: result.insertedId }), 201);
                }
                return json({ error: 'Method not allowed' }, 405);
            }
            const rawId = idMatch[1];
            const id = new ObjectId(rawId);
            if (request.method === 'PUT') {
                const update = { ...siteFields(body), updatedAt: new Date().toISOString() };
                const updated = await sites.findOneAndUpdate({ _id: id }, { $set: update }, { returnDocument: 'after' });
                if (!updated)
                    return json({ error: '站点不存在' }, 404);
                return json(normalize(updated));
            }
            if (request.method === 'DELETE') {
                const result = await sites.deleteOne({ _id: id });
                if (!result.deletedCount)
                    return json({ error: '站点不存在' }, 404);
                return json({ ok: true });
            }
            return json({ error: 'Method not allowed' }, 405);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'Server error';
            if (message.includes('querySrv ENOTFOUND') || message.includes('ENOTFOUND'))
                return json({ error: 'MongoDB 地址无法解析，请检查 MONGODB_URI' }, 503);
            console.error('MongoDB API error:', error);
            return json({ error: 'MongoDB 操作失败，请检查数据库连接和服务日志' }, 503);
        }
        finally {
            await client?.close().catch(() => undefined);
        }
    }
};
