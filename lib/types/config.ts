// 系统配置与邮件模板的形状契约。与后端 vo/ConfigItemVO、vo/MailTemplateVO 对齐。

export type ConfigValueType = "string" | "number" | "boolean" | "secret";

/**
 * 一条配置。
 *
 * <p>secret 类型的 value 永远是 null：后端连掩码都不下发，前端只知道「配过了没有」。
 * 因此保存时留空表示不修改，不能当成「清空」。
 */
export type ConfigItem = {
  key: string;
  group: string;
  label: string;
  description: string | null;
  valueType: ConfigValueType;
  value: string | null;
  sort: number;
  configured: boolean;
};

export type MailTemplate = {
  id: string;
  code: string;
  name: string;
  subject: string;
  body: string;
  variables: string | null;
  status: number;
};

/** 分组标题：新增分组时在这里补一行，未登记的分组按原样显示 */
export const CONFIG_GROUP_LABEL: Record<string, string> = {
  gift: "新人赠送",
  mail: "邮件",
  site: "站点",
  payment: "支付",
  sms: "短信",
  auth: "登录方式",
  search: "搜索服务",
};

export const CONFIG_GROUP_HINT: Record<string, string> = {
  gift: "新账号的会员与额度赠送；两个开关互相独立。",
  mail: "SMTP 改了下一封信就生效，不用重启服务。密码留空表示不修改。",
  site: "站点的对外信息，比如名称与备案号。",
  payment: "支付渠道的密钥；支付宝沙盒与正式环境只是网关地址和密钥不同。",
  sms: "阿里云短信通道与发送风控，全部参数后台可改",
  auth: "登录方式开关，控制登录页展示哪些入口",
  search: "AI 会话联网检索用的 DeepSeek 搜索 Key，与模型 Key 分开管理；留空表示不修改。",
};
