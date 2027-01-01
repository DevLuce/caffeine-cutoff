import { renderAppIconPng } from "@/lib/og/renderAppIcon";

export const dynamic = "force-static";

export function GET() {
  return renderAppIconPng(512);
}
