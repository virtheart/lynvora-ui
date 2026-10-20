"use client";

import { useEffect } from "react";
import { captureRefParam } from "@/lib/services/partner";

/**
 * 邀请归因的落点：任何页面带上 ?ref=XXXXXX 都能被记住。
 *
 * <p>挂在根布局上，而不是只在 /agent 上——分享出去的链接指向首页，
 * 被邀请人可能先逛岗位库、直接扫码登录，落地页并不确定。
 */
export default function RefCapture() {
  useEffect(() => {
    captureRefParam();
  }, []);
  return null;
}
