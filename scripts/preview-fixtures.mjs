// Only the isolated test process resolves these stand-ins.
export const fixture = {};
export const prisma = new Proxy({}, {
    get(_, key) {
        if (key === "$transaction") return fn => fn(fixture.db);
        const member = fixture.db[key];
        return typeof member === "function" ? member.bind(fixture.db) : member;
    },
});
export function serverClient() {
    const id = fixture.id;
    return {
        auth: {getUser:async()=>({data:{user:{id,email:id+"@example.invalid",email_confirmed_at:"fixture",user_metadata:{name:"Preview",role:"ADMIN"}}}})},
        storage: {from:bucket=>({
            async upload(path) {
                const result = await fixture.db.$queryRaw`SELECT 1 FROM kebbimart_media.upload_grants WHERE object_path=${path} AND user_id=${id}::uuid AND expires_at > now()`;
                return {error: result.length === 1 ? null : "No grant"};
            },
            getPublicUrl:path=>({data:{publicUrl:process.env.NEXT_PUBLIC_SUPABASE_URL+"/storage/v1/object/public/"+bucket+"/"+path}}),
        })},
    };
}
