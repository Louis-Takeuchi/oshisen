import {
  isAdminFormPost,
  login,
  seeOther,
} from "../../../../../lib/messages/admin-auth";

export async function POST(request: Request) {
  if (!isAdminFormPost(request)) return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  const result = await login(
    String(form?.get("id") ?? ""),
    String(form?.get("password") ?? ""),
    String(form?.get("code") ?? ""),
    new Date(),
  );
  if (result.ok) return seeOther("/admin/messages", result.cookie);
  if (result.reason === "unavailable") return new Response(null, { status: 404 });
  return seeOther(`/admin/messages/login?error=${result.reason}`);
}
