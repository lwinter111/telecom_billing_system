export const ROLE_ADMIN = 1
export const ROLE_STAFF = 2
export const ROLE_CUSTOMER = 3

export const ROLE_LABELS: Record<number, string> = {
  [ROLE_ADMIN]: '管理员',
  [ROLE_STAFF]: '业务员',
  [ROLE_CUSTOMER]: '普通用户',
}

export const CUSTOMER_STATUS_LABELS: Record<number, string> = {
  0: '欠费',
  1: '正常',
  2: '停机',
  4: '注销',
}

export const PAYMENT_METHODS = ['微信', '支付宝', '现金', '银行卡'] as const
