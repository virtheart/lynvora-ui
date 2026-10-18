// 账号与登录态的形状契约。与后端 entity/VhUser、vo/UserVO、vo/LoginVO 对齐——
// 改动前先对照后端，两边各写一份必然漂。

/** 登录者本人。roles 是启用中的角色码，与后端 BuiltInRole 同源 */
export type AccountUser = {
  /** 19 位雪花 ID，后端出参统一转成字符串，前端全程当字符串用 */
  id: string;
  username: string | null;
  nickname: string;
  /**
   * 头像地址：库里 avatar 列存的是对象名，这个值是出参时按对象名现签的临时 URL，
   * 有时效（别当持久数据缓存）；字段名与后端 UserVO 一致，不叫 avatar 就是为了
   * 和「对象名」区分开。加载失败要能退回兜底。
   */
  avatarUrl: string | null;
  email: string | null;
  phone: string | null;
  /** 是否已绑定微信。后端只下发布尔值，不下发 unionid 本身 */
  wechatBound: boolean;
  /** 是否已绑定支付宝。同微信，只下发布尔值 */
  alipayBound: boolean;
  status: number;
  roles: string[];
  lastLoginTime: string | null;
  createTime: string;
  updateTime: string;
};

/** 前端持有的登录态：一把 token + 它对应的那个人 */
export type Auth = { token: string; user: AccountUser };

/** 后台账号的角色码，与后端 BuiltInRole.ADMIN_CODE 同源 */
export const ADMIN_ROLE_CODE = "admin";

/**
 * 是不是后台账号。
 *
 * <p>放在账号域而不是后台域：前台的守卫也要用它拒绝非管理员进 /console，
 * 让守卫去依赖 types/console（里面全是后台页面的形状）是本末倒置。
 *
 * <p>这只是"界面该不该给"，不是权限本身——每个后台接口都由后端
 * `@SaCheckRole(admin)` 再判一次，改前端绕不过去。
 */
export function isAdminAccount(user: { roles: string[] | undefined }): boolean {
  return user.roles?.includes(ADMIN_ROLE_CODE) ?? false;
}

/**
 * 扫码登录的一次性凭据（出二维码接口的返回）。
 *
 * <p>只有拼授权 URL 要用的五项：AppSecret 不参与，它只在服务端换 token 那一步出现。
 * state 由后端签发并存着（值里带着回跳路径），前端只负责原样带进二维码，
 * 扫完微信会把它和 code 一起送回来。
 */
export type WechatQr = {
  appid: string;
  scope: string;
  redirectUri: string;
  state: string;
  expiresIn: number;
};
