"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "antd";
import { Lock, ShieldAlert, User } from "lucide-react";
import AntdDark from "@/components/antd-dark";
import { signIn, signOut, useAuthReady } from "@/lib/services/auth";
import { isAdminAccount } from "@/lib/types/account";

/**
 * 后台登录卡。
 *
 * <p>一个决定点：本地会话确认到位后，已经有会话就进 /console——is-concurrent=false，
 * 在这里再签一次会顶掉手上的旧 token，所以这页对已登录的人没有意义。
 * 后端没起来时 ready 仍会就位、auth 为 null，表单照常摆，提交失败自然暴露原因。
 *
 * <p>登录成功不等于能进后台：非管理员在这里就停住并说明原因，
 * 而不是先放进 /console 再让接口一个个报 403。
 */
export default function ConsoleLoginCard() {
  const router = useRouter();
  const { ready, auth } = useAuthReady();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const admin = auth ? isAdminAccount(auth.user) : false;

  useEffect(() => {
    if (ready && auth && admin) router.replace("/console");
  }, [ready, auth, admin, router]);

  // 登录态没确认前不摆表单
  if (!ready) return null;
  // 已登录但不是管理员：给说明和出口，别静默跳走
  if (auth && !admin) return <NoAccess nickname={auth.user.nickname} />;
  // 是管理员，正在跳后台
  if (auth) return null;

  const submit = async () => {
    if (!username.trim() || !password) {
      setError("账号和口令都要填。");
      return;
    }
    setPending(true);
    setError("");
    try {
      const next = await signIn(username.trim(), password);
      // 非管理员不跳：上面的 NoAccess 面板会接管这一页
      if (isAdminAccount(next.user)) router.replace("/console");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "登录失败，请重试。");
    } finally {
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

/** 已登录但没有后台权限：不提供"重试"假动作，只给切换账号与回前台两个真出口 */
function NoAccess({ nickname }: { nickname: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const switchAccount = async () => {
    setPending(true);
    try {
      await signOut();
    } finally {
      setPending(false);
    }
  };

  return (
    <AntdDark>
      <div className="w-full max-w-[380px] rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center shadow-2xl shadow-black/40 backdrop-blur-xl">
        <ShieldAlert size={20} className="mx-auto text-amber-300" />
        <h2 className="mt-3 text-base font-semibold text-white">当前账号没有后台权限</h2>
        <p className="mt-2 text-xs leading-5 text-zinc-400">
          「{nickname}」已登录，但后台只对管理员开放。
          <br />
          如果是账号角色配错了，请联系管理员；否则请换用管理员账号。
        </p>
        <div className="mt-5 flex items-center justify-center gap-2">
          <Button size="small" loading={pending} onClick={switchAccount}>
            切换账号
          </Button>
          <Button size="small" type="primary" onClick={() => router.replace("/dashboard")}>
            返回前台
          </Button>
        </div>
      </div>
    </AntdDark>
  );
}
