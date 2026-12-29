# Umami Analytics 统计系统

## 概述

生产站使用[自建 Umami](https://umami.061129.xyz/) 统计访问趋势和用户行为。

| 工具 | 用途 |
| --- | --- |
| Umami | 页面访问、来源、自定义事件和事件属性 |
| Supabase | 站内展示的单张壁纸统计和热门排行 |

---

## 配置方法

在 `.env.production` 中配置自建实例的脚本地址和站点 ID。Fork 部署时请同时替换这两项，或留空停用统计。

```dotenv
VITE_UMAMI_SCRIPT_URL=https://umami.example.com/script.js
VITE_UMAMI_WEBSITE_ID=你的站点ID
```

`src/main.js` 在两项都有值时加载脚本。预渲染页面会复用已有脚本，无需再向 `index.html` 添加标签。开发和测试环境默认关闭统计。

点击热门标签时，路由会先写入筛选参数，再移除默认值。通过 [Umami 的发送前回调](https://docs.umami.is/docs/tracker-configuration#data-before-send) 合并同一文档内连续上报的相同完整 URL。切换页面后再返回、刷新页面和自定义事件均正常计数。

---

## 已追踪的事件

| 事件名称             | 说明            | 追踪数据                                 |
| -------------------- | --------------- | ---------------------------------------- |
| `wallpaper_download` | 壁纸下载        | filename, category, series, format, size |
| `wallpaper_preview`  | 壁纸预览        | asset_key, filename, category, series    |
| `search`             | 搜索            | query, results                           |
| `filter_apply`       | 筛选应用        | type, value                              |
| `theme_change`       | 主题切换        | theme                                    |
| `diy_avatar_click`   | DIY头像工具点击 | source, target_url                       |
| `back_to_top`        | 返回顶部        | scroll_position                          |
| `image_crop`         | 图片裁剪        | action, ...                              |

### 代码位置

事件追踪函数定义在 `src/utils/common/analytics.js`。上表只列出当前页面实际调用的事件，主要集成点：

| 组件/文件                    | 追踪事件                              |
| ---------------------------- | ------------------------------------- |
| `src/composables/useWallpaperDownload.js` | wallpaper_download |
| `src/composables/usePreviewTracking.js` | wallpaper_preview |
| `src/components/search/index.vue` | search |
| `src/components/wallpaper/filter/index.vue` | filter_apply |
| `src/composables/useTheme.js` | theme_change |
| `src/components/avatar/DiyAvatarBanner.vue` | diy_avatar_click |
| `src/components/common/navigation/BackToTop.vue` | back_to_top |
| `src/components/wallpaper/crop/index.vue` | image_crop |

---

## 开发与调试

### 开发环境

开发环境不发送数据到 Umami，只在控制台打印日志：

```
📊 [Analytics] wallpaper_download { filename: 'image.jpg', category: 'anime', ... }
```

### 生产环境验证

1. 打开壁纸站，检查页面中只有一个带 `data-website-id` 的脚本。
2. 切换页面，确认请求发往自建实例的 `/api/send`。
3. 打开一张壁纸，在自建后台的 Wallpaper Gallery 中查看实时访问和 `wallpaper_preview` 事件。

---

## 添加新事件

### 步骤 1：定义追踪函数

在 `src/utils/common/analytics.js` 中添加：

```javascript
export function trackNewEvent(data) {
  trackEvent('new_event_name', {
    field1: data.field1,
    field2: data.field2,
  })
}
```

### 步骤 2：在组件中调用

```vue
<script setup>
import { trackNewEvent } from '@/utils/common/analytics'

function handleAction() {
  // 业务逻辑
  doSomething()
  // 追踪事件
  trackNewEvent({ field1: 'value1', field2: 'value2' })
}
</script>
```

---

## 最佳实践

### 事件命名

- 使用小写字母和下划线：`wallpaper_download`
- 动词+名词形式：`button_click`, `form_submit`

### 事件数据

- 只追踪必要数据
- 不追踪隐私信息
- 每个事件不超过 5 个字段

### 追踪时机

- 在操作**成功完成后**追踪
- 例如下载事件应在下载成功后追踪

---

## 相关链接

- [Umami 官方文档](https://umami.is/docs)
- [Umami 跟踪脚本配置](https://docs.umami.is/docs/tracker-configuration)
