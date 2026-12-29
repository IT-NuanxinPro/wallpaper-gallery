import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/stores/auth'
import { signalAppReady } from '@/utils/platform/appReady'
import { prepareDetailStyles } from '@/utils/platform/detailStyles'
import App from './App.vue'
import router from './router'

import 'element-plus/es/components/message/style/css'

// 自定义 flexible 适配方案（PC 端保持设计稿尺寸，移动端等比缩放）
import '@/utils/platform/flexible'

// ========================================
// 旧版 Hash 路由兼容处理
// ========================================
// 如果用户访问的是旧的 hash URL（如 /#/desktop），
// 自动重定向到新的 history URL（如 /desktop）
function handleLegacyHashUrl() {
  const hash = window.location.hash
  // 检查是否是旧的 hash 路由格式：#/xxx
  if (hash && hash.startsWith('#/')) {
    const path = hash.slice(1) // 移除 # 号，保留 /desktop
    // 使用 replaceState 避免产生历史记录
    window.history.replaceState(null, '', path)
  }
}

// 在路由初始化前处理旧 hash URL
handleLegacyHashUrl()

const umamiScriptUrl = import.meta.env.VITE_UMAMI_SCRIPT_URL
const umamiWebsiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID
if (umamiScriptUrl && umamiWebsiteId) {
  // 热门标签先写入筛选参数再精简地址，Umami 会连续上报两次相同的最终 URL。
  let lastPageUrl
  window.umamiBeforeSend = (type, payload) => {
    if (type !== 'event' || payload.name)
      return payload
    if (payload.url === lastPageUrl)
      return false
    lastPageUrl = payload.url
    return payload
  }

  // 预渲染页面已包含统计脚本，客户端接管时避免重复加载。
  if (!document.querySelector('script[data-website-id]')) {
    const script = document.createElement('script')
    script.async = true
    script.src = umamiScriptUrl
    script.dataset.websiteId = umamiWebsiteId
    script.dataset.beforeSend = 'umamiBeforeSend'
    document.head.prepend(script)
  }
}

const { initTheme } = useTheme()
initTheme()

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
useAuthStore(pinia).initialize().catch((error) => {
  console.warn('[main] 初始化认证状态失败:', error)
})
prepareDetailStyles().then(() => {
  app.use(router)
  app.mount('#app')
  document.documentElement.removeAttribute('data-static-page')
  return signalAppReady(router)
}).then(() => {
  document.querySelector('[data-page-fallback]')?.remove()
}).catch((error) => {
  // 首屏脚本或样式失败时保留已经排版的服务端详情及可用链接。
  console.warn('[main] 首屏接管失败:', error)
})
