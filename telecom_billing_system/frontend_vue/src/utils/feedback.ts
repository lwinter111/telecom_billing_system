type FeedbackType = 'success' | 'info' | 'warning' | 'error'

type ActiveToast = {
  element: HTMLDivElement
  timer: number
}

const ROOT_ID = 'app-feedback-root'
let activeToast: ActiveToast | null = null

function ensureRoot() {
  let root = document.getElementById(ROOT_ID) as HTMLDivElement | null
  if (!root) {
    root = document.createElement('div')
    root.id = ROOT_ID
    root.className = 'app-feedback-root'
    document.body.appendChild(root)
  }
  return root
}

function dismissToast(toast: ActiveToast | null) {
  if (!toast) return
  window.clearTimeout(toast.timer)
  toast.element.classList.remove('is-visible')
  window.setTimeout(() => {
    toast.element.remove()
  }, 220)
  if (activeToast === toast) {
    activeToast = null
  }
}

function getLabel(type: FeedbackType) {
  if (type === 'success') return '操作成功'
  if (type === 'warning') return '请注意'
  if (type === 'error') return '操作失败'
  return '提示'
}

function getSymbol(type: FeedbackType) {
  if (type === 'success') return '✓'
  if (type === 'warning') return '!'
  if (type === 'error') return '×'
  return 'i'
}

function showFeedback(type: FeedbackType, message: string, duration: number) {
  const root = ensureRoot()
  dismissToast(activeToast)

  const toast = document.createElement('div')
  toast.className = `app-feedback-toast app-feedback-toast--${type}`
  toast.setAttribute('role', 'alert')
  toast.setAttribute('aria-live', 'assertive')

  const badge = document.createElement('span')
  badge.className = 'app-feedback-badge'
  badge.textContent = getSymbol(type)

  const content = document.createElement('div')
  content.className = 'app-feedback-content'

  const title = document.createElement('div')
  title.className = 'app-feedback-title'
  title.textContent = getLabel(type)

  const body = document.createElement('div')
  body.className = 'app-feedback-message'
  body.textContent = message

  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'app-feedback-close'
  close.textContent = '知道了'

  content.appendChild(title)
  content.appendChild(body)
  toast.appendChild(badge)
  toast.appendChild(content)
  toast.appendChild(close)
  root.appendChild(toast)

  const timer = window.setTimeout(() => dismissToast(activeToast), duration)
  const nextToast = { element: toast, timer }
  activeToast = nextToast

  close.addEventListener('click', () => dismissToast(nextToast))
  requestAnimationFrame(() => {
    toast.classList.add('is-visible')
  })
}

export function showSuccess(message: string) {
  showFeedback('success', message, 2600)
}

export function showInfo(message: string) {
  showFeedback('info', message, 2600)
}

export function showWarning(message: string) {
  showFeedback('warning', message, 3200)
}

export function showError(message: string) {
  showFeedback('error', message, 4200)
}
