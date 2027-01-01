# FH6 Pascal Fix — 官方网站

《极限竞速：地平线6》NVIDIA Pascal（GTX 10 系）阳光与动态阴影修复的官方网站（静态站）。

- 设计：液态玻璃（Liquid Glass）× Microsoft Fluent 风格，纯 HTML / CSS / JS，无外部依赖
- 在线地址：GitHub Pages
- 页面内容：问题说明 / 修复原理 / 下载 / 安装与验证 / 性能优化 / 实测记录 / 更新日志 / FAQ

## 目录结构

```
index.html      首页
styles.css      液态玻璃 Fluent 主题
app.js          对比滑块、滚动显现、数字动画、复制按钮
assets/         favicon 与预览截图
downloads/      修复包 FH6-Pascal-Fix.zip 与完整说明 README-zh.md
.nojekyll       禁用 Jekyll 处理
```

## 本地预览

```bash
python -m http.server 8123 --bind 127.0.0.1
# 打开 http://127.0.0.1:8123/
```

## 部署

GitHub Pages，`main` 分支根目录。推送后自动构建。

## 致谢与许可

- 代理与思路：[Juranec/fh6-pascal-shadows-fix](https://github.com/Juranec/fh6-pascal-shadows-fix)（MIT），fork：[QuozPowa/fh6-pascal-shadows-fix](https://github.com/QuozPowa/fh6-pascal-shadows-fix)
- DirectX Shader Compiler（MIT）
- 本项目为社区项目，与 Microsoft、Turn 10 Studios、Playground Games、Steam 无关联。
