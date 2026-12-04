# 通用照明事业群项目周报

GitHub Pages 地址：

https://debangww.github.io/

## 当前内容

- 商用照明事业部、民用照明事业部项目周报
- 项目全景、开发处项目总览、项目明细、关注项目
- WPS 数据导入、红色字体保留、完成确认与数据校验
- 完成确认支持一键全部撤销，并在导入新一周数据时自动清空
- 项目明细置顶显示 NPI 与项目等级
- 协调事项可直接编辑并自动保存到当前浏览器
- 支持仅导出平台修改过的项目，内容为项目号、项目名称、修改过的任务
- 商用照明事业部开放维护；民用照明事业部保留查看，不再提供编辑、确认或 WPS 维护入口
- 已打开的网页会自动检查新发布数据，并绕过旧本地快照刷新到最新内容

## 一键发布

默认发布目录：

```text
..\wps-1-ai\outputs\commercial-weekly-dashboard
```

在仓库目录运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\publish-site.ps1
```

也可以直接双击：

```text
发布网页.cmd
```

发布其他静态网页：

```powershell
.\tools\publish-site.ps1 -SourcePath "D:\path\to\your-site" -Message "更新网页内容"
```

脚本会复制静态文件、创建 Git 提交并推送到 `main` 分支。每次发布都会保留在 Git 历史中，可随时回退。

## 共享编辑

查看网页不需要登录。需要参与共享编辑的同事：

1. 打开网页右上角“共享同步”。
2. 创建一个 GitHub Fine-grained personal access token。
3. 令牌仅授权 `debangww/debangww.github.io` 仓库。
4. 仓库权限设置 `Contents: Read and write`。
5. 将令牌粘贴到网页并连接。

令牌只保存在当前浏览器会话，不写入网页源码。连接后，协调事项和完成状态会写入仓库中的 `shared-state.json`，其他同事刷新或等待自动同步即可看到。

## 目录说明

```text
index.html          网页入口
app.js              页面交互
styles.css          页面样式
data.js             当前周报数据
vendor/             Excel 解析组件
tools/              发布维护脚本
```

## 注意

- 当前数据来自 WPS 导出文件，网页端重新导入 WPS 文件后，再执行一键发布即可更新外网页面。
- `data.js` 已内置当前周报数据。
- GitHub Pages 部署完成后通常需要约 1 分钟生效。
