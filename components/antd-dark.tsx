"use client";

import { ConfigProvider, theme as antdTheme } from "antd";

// antd 全站固定暗色：页面各自包一层，避免放进根 layout 触发预渲染期的 cssinjs 时钟读取
export default function AntdDark({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider theme={{ algorithm: antdTheme.darkAlgorithm }}>
      {children}
    </ConfigProvider>
  );
}
