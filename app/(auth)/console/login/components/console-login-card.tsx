"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "antd";
import { Lock, User } from "lucide-react";
import AntdDark from "@/components/antd-dark";
import { signIn, useAuthReady } from "@/lib/services/auth";

/**
 * 后台登录卡。
 *
 * 一个决定点：本地会话确认到位后，已经有会话就进 /console——is-concurrent=false，
 * 在这里再签一次会顶掉手上的旧 token，所以这页对已登录的人没有意义。
 * 后端没起来时 ready 仍会就位、auth 为 null，表单照常摆，提交失败自然暴露原因。
 */
export default function ConsoleLoginCard() {
  const router = useRouter();
  const { ready, auth } = useAuthReady();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && auth) router.replace("/console");
  }, [ready, auth, router]);

  // 登录态没确认前、或已经有去处时，不摆表单
  if (!ready || auth) return null;

  const submit = async () => {
    if (!username.trim() || !password) {
      setError("账号和口令都要填。");
      return;
    }
    setPending(true);
    setError("");
    try {
      await signIn(username.trim(), password);
      router.replace("/console");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "登录失败，请重试。");
      setPending(false);
    }
  };

  return (
    <AntdDark>
      <div className="w-full max-w-[380px] rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <h2 className="text-xl font-semibold text-white">后台登录</h2>

        <div className="mt-5 flex flex-col gap-3.5">
          <Input
            size="large"
            allowClear
            variant="filled"
            prefix={<User size={16} className="text-zinc-500" />}
            placeholder="账号"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
          <Input.Password
            size="large"
            variant="filled"
            prefix={<Lock size={16} className="text-zinc-500" />}
            placeholder="口令"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onPressEnter={submit}
          />

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <Button size="large" type="primary" block loading={pending} disabled={pending} onClick={submit}>
            登录
          </Button>
        </div>
      </div>
    </AntdDark>
  );
}
