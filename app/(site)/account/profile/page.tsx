"use client";

import { CameraOutlined, MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, InputNumber, Progress, Select } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import AntdDark from "@/components/antd-dark";
import PageHeader from "../../components/page-header";
import UserAvatar from "../../components/user-avatar";
import HonorList from "./components/honor-list";
import { updateUser, useCurrentUser } from "@/lib/services/auth";
import { fetchRegions } from "@/lib/services/dict";
import {
  fetchProfile,
  updateProfile,
  uploadProfileAvatar,
  type UserProfile,
} from "@/lib/services/profile";
import { cityGroups, type SelectGroup } from "@/lib/types/dict";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

function Section({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="mb-3">
      <div className="text-sm font-medium text-zinc-100">{title}</div>
      <div className="mt-0.5 text-[11.5px] text-zinc-500">{hint}</div>
    </div>
  );
}

/**
 * 个人信息。表单是「整段提交」语义：教育/经历/技能都在前端列表里编辑，
 * 保存时一次 PUT 覆盖对应段——服务端不猜哪条是新增、哪条是修改。
 *
 * <p>AI 在会话里改资料走的是另一条路（确认卡片 → /api/agent/chat/resume），
 * 这里是用户自己的编辑入口，本人操作即授权。
 */
export default function ProfilePage() {
  const [form] = Form.useForm();
  const user = useCurrentUser();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [cityGroupsOptions, setCityGroupsOptions] = useState<SelectGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [tip, setTip] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [data, regions] = await Promise.all([
        fetchProfile(),
        fetchRegions().catch(() => []),
      ]);
      setProfile(data);
      setCityGroupsOptions(cityGroups(regions));
      form.setFieldsValue({
        ...data,
        educations: data.educations.length ? data.educations : [{}],
        experiences: data.experiences.length ? data.experiences : [{}],
        skills: data.skills.length ? data.skills : [{}],
        awards: data.awards.length ? data.awards : [{}],
        certificates: data.certificates.length ? data.certificates : [{}],
      });
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读取个人信息失败");
    } finally {
      setLoading(false);
    }
  }, [form]);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load();
    })();
  }, [load]);

  const onAvatarPick = async (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("照片只支持 jpg、png、webp。");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError("照片不能超过 2MB。");
      return;
    }
    setUploadingAvatar(true);
    setError("");
    setTip("");
    try {
      const { url } = await uploadProfileAvatar(file);
      updateUser({ avatarUrl: url });
      setTip("照片已更新。");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "照片上传失败");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const onFinish = async (values: Record<string, unknown>) => {
    setSaving(true);
    setTip("");
    try {
      const cleanArray = (list: unknown) =>
        Array.isArray(list)
          ? list.filter((item) =>
              item && typeof item === "object"
                ? Object.values(item).some((value) => value !== undefined && value !== null && value !== "")
                : false,
            )
          : [];
      const next = await updateProfile({
        realName: values.realName as string,
        phone: values.phone as string,
        email: values.email as string,
        wechatId: values.wechatId as string,
        qq: values.qq as string,
        cityCode: (values.cityCode as string) ?? "",
        jobStatus: (values.jobStatus as string) ?? "",
        graduationYear: values.graduationYear as number,
        targetRole: values.targetRole as string,
        targetCity: values.targetCity as string,
        expectedSalary: values.expectedSalary as string,
        summary: values.summary as string,
        educations: cleanArray(values.educations) as UserProfile["educations"],
        experiences: cleanArray(values.experiences) as UserProfile["experiences"],
        skills: cleanArray(values.skills) as UserProfile["skills"],
        awards: cleanArray(values.awards) as UserProfile["awards"],
        certificates: cleanArray(values.certificates) as UserProfile["certificates"],
      });
      setProfile(next);
      setTip("已保存。下次对话会直接使用这些信息，不用再重复介绍。");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AntdDark>
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <PageHeader
        eyebrow="Account / Profile"
        title="个人信息"
        description="补齐学历、经历、技能、荣誉与证书，AI 推荐岗位和改简历时会直接使用"
      />

      <div className="rounded-xl hairline bg-white/[0.03] p-4">
        <div className="flex flex-wrap items-center gap-4">
          <UserAvatar
            key={user?.avatarUrl ?? "no-avatar"}
            className="h-16 w-16"
            iconSize={26}
          />
          <div className="min-w-0">
            <div className="text-sm text-zinc-100">个人照片（账号头像）</div>
            <div className="mt-0.5 text-[11.5px] text-zinc-500">
              支持 jpg、png、webp，2MB 以内；简历里的证件照在简历编辑器中单独上传
            </div>
            <div className="mt-2">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => void onAvatarPick(event.target.files?.[0])}
              />
              <Button
                size="small"
                icon={<CameraOutlined />}
                loading={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
              >
                上传照片
              </Button>
            </div>
          </div>
        </div>
      </div>

      {profile && (
        <div className="rounded-xl hairline bg-white/[0.03] p-4">
          <div className="flex flex-wrap items-center gap-4">
            <Progress
              type="circle"
              size={56}
              percent={profile.completeness}
              strokeColor="#a78bfa"
            />
            <div className="min-w-0 text-xs leading-5 text-zinc-400">
              <div className="text-sm text-zinc-100">资料完整度 {profile.completeness}%</div>
              {profile.missing.length > 0 ? (
                <div>还缺：{profile.missing.join("、")}</div>
              ) : (
                <div>五个关键部分都齐了</div>
              )}
            </div>
          </div>
        </div>
      )}

      {error && <div className="text-xs text-rose-300">{error}</div>}
      {tip && <div className="text-xs text-emerald-300">{tip}</div>}

      {/* 卡片外观放外层 div：antd 的 :where(.css-xxx).ant-form{padding:0} 与 Tailwind 同特异性，
          运行时注入的顺序又在 Tailwind 之后，写在 <Form> 上的内边距会被它吃掉（此前表单贴边就是这么来的）。 */}
      <div className="@container rounded-xl hairline bg-white/[0.03] p-4 sm:p-5">
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        disabled={loading}
      >
        <Section
          title="基本信息"
          hint="姓名、联系方式与当前身份。手机号、邮箱、微信号、QQ 号是简历上给 HR 看的联系方式；接收站内信、到期提醒与退款通知的绑定在「账号与安全」里设置，两者互不影响。"
        />
        <div className="grid grid-cols-1 gap-x-4 @lg:grid-cols-2 @4xl:grid-cols-3">
          <Form.Item label="姓名" name="realName">
            <Input placeholder="张三" />
          </Form.Item>
          <Form.Item label="所在城市" name="cityCode" extra="简历抬头显示的城市">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="选择城市"
              options={cityGroupsOptions}
            />
          </Form.Item>
          <Form.Item label="手机号" name="phone">
            <Input placeholder="用于 HR 联系" />
          </Form.Item>
          <Form.Item label="邮箱" name="email">
            <Input placeholder="name@example.com" />
          </Form.Item>
          <Form.Item label="微信号" name="wechatId">
            <Input placeholder="HR 联系用，可留空" />
          </Form.Item>
          <Form.Item label="QQ 号" name="qq">
            <Input placeholder="HR 联系用，可留空" />
          </Form.Item>
          <Form.Item label="求职身份" name="jobStatus">
            <Select
              allowClear
              placeholder="选择"
              options={["在校生", "应届生", "在职", "待业"].map((value) => ({ value, label: value }))}
            />
          </Form.Item>
          <Form.Item label="毕业年份" name="graduationYear">
            <InputNumber style={{ width: "100%" }} min={2000} max={2100} placeholder="2027" />
          </Form.Item>
          <Form.Item label="目标岗位" name="targetRole">
            <Input placeholder="产品经理 / 后端开发" />
          </Form.Item>
          <Form.Item label="期望城市" name="targetCity" extra="想投的城市">
            <Input placeholder="上海" />
          </Form.Item>
          <Form.Item label="期望薪资" name="expectedSalary">
            <Input placeholder="20-30k" />
          </Form.Item>
        </div>
        <Form.Item label="自我描述" name="summary">
          <Input.TextArea rows={3} placeholder="一句话介绍自己的优势与方向" />
        </Form.Item>

        <Section title="教育经历" hint="从最高学历开始写，AI 会用它判断届别与学历门槛" />
        <Form.List name="educations">
          {(fields, { add, remove }) => (
            <>
              {fields.map((field, index) => (
                <div key={field.key} className="mb-3 rounded-lg hairline-faint p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs text-zinc-500">教育经历 {index + 1}</span>
                    {fields.length > 1 && (
                      <MinusCircleOutlined
                        className="text-zinc-500 hover:text-rose-300"
                        onClick={() => remove(field.name)}
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-x-4 @lg:grid-cols-2 @4xl:grid-cols-3">
                    <Form.Item label="学校" name={[field.name, "school"]}>
                      <Input placeholder="XX 大学" />
                    </Form.Item>
                    <Form.Item label="专业" name={[field.name, "major"]}>
                      <Input placeholder="计算机科学与技术" />
                    </Form.Item>
                    <Form.Item label="学历" name={[field.name, "degree"]}>
                      <Select
                        allowClear
                        options={["大专", "本科", "硕士", "博士"].map((value) => ({
                          value,
                          label: value,
                        }))}
                      />
                    </Form.Item>
                    <Form.Item label="入学年份" name={[field.name, "startYear"]}>
                      <InputNumber style={{ width: "100%" }} min={2000} max={2100} />
                    </Form.Item>
                    <Form.Item label="毕业年份" name={[field.name, "endYear"]}>
                      <InputNumber style={{ width: "100%" }} min={2000} max={2100} />
                    </Form.Item>
                  </div>
                </div>
              ))}
              <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>
                添加教育经历
              </Button>
            </>
          )}
        </Form.List>

        <div className="mt-6">
          <Section title="工作 / 实习 / 项目经历" hint="写清做了什么、做出了什么结果" />
        </div>
        <Form.List name="experiences">
          {(fields, { add, remove }) => (
            <>
              {fields.map((field, index) => (
                <div key={field.key} className="mb-3 rounded-lg hairline-faint p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs text-zinc-500">经历 {index + 1}</span>
                    {fields.length > 1 && (
                      <MinusCircleOutlined
                        className="text-zinc-500 hover:text-rose-300"
                        onClick={() => remove(field.name)}
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-x-4 @lg:grid-cols-2 @4xl:grid-cols-3">
                    <Form.Item label="公司 / 项目" name={[field.name, "company"]}>
                      <Input placeholder="XX 科技" />
                    </Form.Item>
                    <Form.Item label="职位 / 角色" name={[field.name, "title"]}>
                      <Input placeholder="产品实习生" />
                    </Form.Item>
                    <Form.Item label="类型" name={[field.name, "type"]}>
                      <Select
                        allowClear
                        options={["全职", "实习", "项目"].map((value) => ({ value, label: value }))}
                      />
                    </Form.Item>
                    <Form.Item label="开始时间" name={[field.name, "startDate"]}>
                      <Input placeholder="2026-03" />
                    </Form.Item>
                    <Form.Item label="结束时间" name={[field.name, "endDate"]}>
                      <Input placeholder="2026-08 / 至今" />
                    </Form.Item>
                  </div>
                  <Form.Item label="做了什么" name={[field.name, "description"]}>
                    <Input.TextArea rows={2} placeholder="负责什么、怎么做的、结果如何" />
                  </Form.Item>
                </div>
              ))}
              <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>
                添加经历
              </Button>
            </>
          )}
        </Form.List>

        <div className="mt-6">
          <Section title="技能" hint="工具、语言等，等级 1-5" />
        </div>
        <Form.List name="skills">
          {(fields, { add, remove }) => (
            <>
              {fields.map((field) => (
                <div key={field.key} className="mb-2 flex items-center gap-2">
                  {/* 弹性宽度代替固定 220/110：窄卡片时技能名自动让位给熟练度，不会把表单撑出横向滚动 */}
                  <Form.Item name={[field.name, "name"]} className="mb-0 min-w-0 flex-1">
                    <Input placeholder="技能名，如 SQL" />
                  </Form.Item>
                  <Form.Item name={[field.name, "level"]} className="mb-0 w-[104px] shrink-0">
                    <Select
                      allowClear
                      placeholder="熟练度"
                      options={[1, 2, 3, 4, 5].map((value) => ({
                        value,
                        label: `${value} 级`,
                      }))}
                    />
                  </Form.Item>
                  <MinusCircleOutlined
                    className="shrink-0 text-zinc-500 hover:text-rose-300"
                    onClick={() => remove(field.name)}
                  />
                </div>
              ))}
              <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>
                添加技能
              </Button>
            </>
          )}
        </Form.List>

        <HonorList
          name="awards"
          title="荣誉奖项"
          hint="奖学金、竞赛名次、优秀员工等，写清奖项名称与获得时间"
          itemLabel="奖项"
          namePlaceholder="国家奖学金 / 蓝桥杯省一等奖"
          detailPlaceholder="评选范围、名次或含金量，可留空"
        />
        <HonorList
          name="certificates"
          title="证书"
          hint="语言、职业资格与技术认证；简历导入时会带入「证书」章节"
          itemLabel="证书"
          namePlaceholder="CET-6 / PMP / 软考中级"
          detailPlaceholder="分数、发证机构或有效期，可留空"
        />

        <div className="mt-6 flex justify-end">
          <Button type="primary" htmlType="submit" loading={saving}>
            保存个人信息
          </Button>
        </div>
      </Form>
      </div>
    </div>
    </AntdDark>
  );
}
