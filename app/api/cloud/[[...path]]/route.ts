/**
 * 管理端云函数代理：浏览器请求同源 /api/cloud/*，由服务端转发到 CloudBase，避免 CORS。
 */
import { NextRequest, NextResponse } from "next/server";

const CLOUD_BASE =
  process.env.NEXT_PUBLIC_CLOUD_BASE_URL ||
  "https://cloud1-9glxfxp44fad9c36.service.tcloudbase.com";

const ADMIN_TOKEN = "admin-token-placeholder";

/** 逻辑路径（供云函数路由）：['fn-master','master','enterprise-customers'] -> '/master/enterprise-customers' */
function logicalPath(pathSegments: string[]): string {
  if (pathSegments.length < 2) return "";
  return "/" + pathSegments.slice(1).join("/");
}

/** 转发到 CloudBase 的路径：使用完整路径，与控制台「触发路径」前缀匹配（如 /fn-master 可匹配 /fn-master/master/...） */
function triggerPath(pathSegments: string[]): string {
  return pathSegments?.length ? "/" + pathSegments.join("/") : "";
}

function buildUrl(
  pathStr: string,
  search: string,
  addAdminToken: boolean,
  pathLogical?: string
): string {
  const params = new URLSearchParams(search);
  if (addAdminToken) params.set("_adminToken", ADMIN_TOKEN);
  if (pathLogical) params.set("_path", pathLogical);
  const qs = params.toString();
  return qs ? `${CLOUD_BASE}${pathStr}?${qs}` : `${CLOUD_BASE}${pathStr}`;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  const { path } = await context.params;
  if (!path?.length) {
    return NextResponse.json({ code: 400, msg: "path required" }, { status: 400 });
  }
  const pathStr = triggerPath(path); // 完整路径，如 /fn-master/master/enterprise-customers
  const search = _request.nextUrl.searchParams.toString();
  const auth = _request.headers.get("authorization") || "";
  const token = auth ? auth.replace(/^Bearer\s+/i, "").trim() : ADMIN_TOKEN;
  const url = buildUrl(pathStr, search, !!token, logicalPath(path));
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: auth } : {}),
        ...(token ? { "X-Admin-Token": token } : {}),
      },
    });
    const body = await res.json().catch(() => ({}));
    return NextResponse.json(body, { status: res.status });
  } catch (e) {
    console.error("[api/cloud] GET", url, e);
    return NextResponse.json(
      { code: 500, msg: String((e as Error).message) },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  const { path } = await context.params;
  if (!path?.length) {
    return NextResponse.json({ code: 400, msg: "path required" }, { status: 400 });
  }
  const pathStr = triggerPath(path); // 完整路径
  const auth = request.headers.get("authorization") || "";
  const token = auth ? auth.replace(/^Bearer\s+/i, "").trim() : ADMIN_TOKEN;
  const url = buildUrl(pathStr, "", !!token, logicalPath(path));
  let body: string | undefined;
  try {
    body = await request.text();
  } catch {
    body = undefined;
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: auth } : {}),
        ...(token ? { "X-Admin-Token": token } : {}),
      },
      ...(body ? { body } : {}),
    });
    const json = await res.json().catch(() => ({}));
    return NextResponse.json(json, { status: res.status });
  } catch (e) {
    console.error("[api/cloud] POST", url, e);
    return NextResponse.json(
      { code: 500, msg: String((e as Error).message) },
      { status: 500 }
    );
  }
}
