import {
  isAdminFormPost,
  seeOther,
  sessionCookie,
} from "../../../../../lib/messages/admin-auth";

export async function POST(request: Request) {
  if (!isAdminFormPost(request)) return new Response(null, { status: 403 });
  return seeOther("/admin/messages/login", sessionCookie("", 0));
}
