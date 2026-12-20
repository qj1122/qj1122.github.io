# 安全笔记博客 —— 使用手册

一套已经跑通的 Hexo + NexT + GitHub Pages 环境。本地能预览，推到 GitHub 自动上线。

---

## 一、当前状态

| 项目 | 状态 |
| --- | --- |
| Node.js | v22.23.4 ✅ |
| npm | 10.9.9 ✅ |
| Git | 2.55.0 ✅ |
| Hexo | 7.3.0 ✅ |
| 主题 | NexT 8.29.1（Gemini 布局）✅ |
| 站点配置 | 已填 `qj1122`，无残留占位符 ✅ |
| 本地构建 | 通过，56 个文件，425ms ✅ |
| 本地仓库 | 已初始化，提交 `96b2e65` → `ae45aa9` → `01fd5da` ✅ |
| 远程仓库 | `github.com/qj1122/qj1122.github.io` ✅ |
| 自动部署 | 已跑通，push 即上线 ✅ |
| **线上地址** | **https://qj1122.github.io —— 已上线** ✅ |
| 本地预览 | http://localhost:4000 运行中 |

> 上线核验（2026-12-12 19:00）：首页 200 / 文章页 200 / `search.xml` 200；
> 站内链接全部指向 `qj1122.github.io`；文章页 8 个代码块、9 条目录、10 张表格渲染正常。


---

## 二、目录结构（只需要记住这几个）

```
blog/
├── _config.yml              # 主配置：站点名、URL、固定链接、代码高亮
├── _config.next.yml         # 主题配置：菜单、配色、搜索、目录、代码块
├── package.json             # 依赖清单
├── package-lock.json        # 依赖锁（已锁定到 npm 官方源，CI 用）
├── .github/workflows/
│   └── deploy.yml           # 自动构建部署流水线
├── tools/init.sh            # 一键替换 YOURNAME 占位符 + 建仓
├── scaffolds/               # 新建文章时的模板（一般不用动）
├── source/
│   ├── _posts/              # ★ 你的所有文章都在这里
│   │   ├── writing-guide.md #   写作模板，先看这篇
│   │   └── writing-guide/   #   这篇的图片目录
│   ├── about/index.md       # 关于页
│   ├── tags/index.md        # 标签页（自动汇总）
│   └── categories/index.md  # 分类页（自动汇总）
└── public/                  # 构建产物，不用管，已被 .gitignore 忽略
```

**核心认知：只有 `source/` 里的东西是你的资产，其他都是脚手架。** 只要 `source/_posts/` 在，换电脑、重装系统都不怕。

---

## 三、日常写作流程（90% 的时间只用这三条命令）

```bash
cd C:/Users/25903/WorkBuddy/2026-12-11-22-07-19/blog

hexo new "文章标题"      # 1. 新建
hexo s                  # 2. 本地预览 http://localhost:4000
                        # 3. 写完，推上去
git add . && git commit -m "post: 标题" && git push
```

`hexo s` 支持热重载，**改 md 文件、存盘、浏览器自动刷新**，不用重启。按 `Ctrl+C` 停止。

推送后大约 1 分钟，GitHub Actions 自动构建完成，网站更新。

### 文章写在哪、怎么命名

文章落在 `source/_posts/`。文件名建议 `分类-主题.md`，例如：

```
sqli-union-bypass-waf.md
htb-pilgrimage-walkthrough.md
cve-2021-44228-log4shell.md
```

纯英文文件名不是为了好看，是为了：终端 tab 补全不会乱码、Git 不会出现路径编码问题、跨平台不会出错。

访问链接跟文件名无关（用的是 `abbrlink` 生成的 8 位短码，比如 `/posts/ad1e6d11/`），所以**文件名随便改，链接不会失效**。这是写技术博客最关键的一个设计——发出去的链接永远是活的。

### front-matter 最小可用版

```yaml
---
title: 标题
date: 2026-12-11 22:10:00
categories:
  - Web安全
tags:
  - SQL注入
description: 一句话摘要，显示在首页和搜索结果
---
```

详细字段和完整 Writeup 骨架见 `source/_posts/writing-guide.md`。

---

## 可视化编辑器：直接在网页上改，即时看效果

双击桌面上的 `博客编辑器.bat`（或 `tools/editor/start-editor.bat`），浏览器会自动打开 <http://127.0.0.1:4100/editor>。启动脚本会自动定位本机的 node.exe 绝对路径，不依赖系统 PATH。

- 左侧选文章 / 新建，中间写 Markdown，右侧是真实博客预览（同一套 Hexo 渲染）
- 点「保存并刷新预览」或 `Ctrl+S`：保存后自动重新构建（约 1 秒），右侧马上刷新，不用手动上传或等 Actions
- 截图直接粘贴或拖进编辑区，会自动传到 `source/_posts/文章名/` 并插入 `![](文件名)`
- 写完点「发布到线上」：自动 `git add / commit / push`，约 1 分钟后线上更新
- 关闭弹出的黑色窗口即停止；不需要再单独开 `hexo server`
- 编辑器只监听 `127.0.0.1:4100`，是本机工具，不对外网开放

---

## 四、第一次上线（手动做一次，之后永不重复）

### 第 1 步：替换占位符 ✅ 已完成（2026-12-12）

账号 `qj1122`，执行结果：

- `_config.yml` / `_config.next.yml` / `source/about/index.md` 里的 `YOURNAME` 已全部替换（残留 0 处）
- `url: https://qj1122.github.io`
- git 全局身份：`qj1122 / qj1122@users.noreply.github.com`（用 GitHub 的 noreply 邮箱，真实邮箱不暴露在公开仓库的提交记录里）
- 本地仓库已初始化，首次提交 `96b2e65`，共 18 个文件
- 远程已绑定 `origin -> https://github.com/qj1122/qj1122.github.io.git`

如果你想换显示名或改用真实邮箱（比如想让 GitHub 把提交计入贡献图），执行：

```bash
cd C:/Users/25903/WorkBuddy/2026-12-11-22-07-19/blog
git config --global user.name "你的名字"
git config --global user.email "你的邮箱"
sed -i 's/^author: .*/author: 你的名字/' _config.yml
```

下面这段是原始脚本说明，留档备用（换电脑重搭时还要用）：

```bash
bash tools/init.sh <GitHub用户名> "显示名" "邮箱"
```

脚本做四件事：

1. 把三个文件里的 `YOURNAME` 全替换掉
2. 设置 git 全局身份（已存在则跳过）
3. `git init -b main` 并完成首次提交
4. 绑定远程地址 `https://github.com/你的用户名/你的用户名.github.io.git`

### 第 2 步：在 GitHub 建仓库 ← **当前卡在这里**

浏览器打开 <https://github.com/new>，仓库名必须写成：

```
qj1122.github.io
```

**只勾 Public，不要勾 "Add a README file"，不要选 .gitignore，不要选 license。** 仓库必须是空的，否则首次 push 会冲突。

### 第 3 步：推送

```bash
cd C:/Users/25903/WorkBuddy/2026-12-11-22-07-19/blog
git push -u origin main
```

首次会弹窗要求登录。选 `Sign in with your browser`，浏览器授权一次就记住。如果命令行卡住不动，改用 Personal Access Token：

1. GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token
2. 勾选 `repo` 权限，生成后复制
3. push 时密码框粘贴这个 token（不是账号密码）

### 第 4 步：开启 Pages（关键，漏了这步网站打不开）

仓库页面 → **Settings** → 左侧 **Pages** → **Build and deployment** → **Source** 选 **GitHub Actions**。

不要选 "Deploy from a branch"。这个项目用官方的 Pages Actions 部署，选错会 404。

> **注意**：仓库名恰好叫 `用户名.github.io` 时，GitHub 有时会**自动**把 Pages 打开，
> 并且 Source 默认落在 "Deploy from a branch"。先去 Settings → Pages 看一眼，
> 如果已经是 "Deploy from a branch"，手动改成 "GitHub Actions"，否则 Actions 部署的产物不会生效。

### 第 5 步：等首次构建

仓库页面 → **Actions** 标签页，能看到 `Deploy Hexo to GitHub Pages` 正在跑。绿勾后访问：

```
https://qj1122.github.io
```

首次可能有 1-2 分钟 CDN 延迟，404 就刷新一下，等几分钟。

---

## 五、以后加文章，流程只有一步

```bash
hexo new "新文章"        # 写完内容
git add . && git commit -m "post: 新文章" && git push
```

推送即上线。本地环境坏了、换电脑了，只要能 `git clone` 下来重新 `npm install` 就能继续写，因为 `source/` 在仓库里。

甚至可以直接在 GitHub 网页上新建 `source/_posts/xxx.md` 提交，一样会自动构建。手机上也能发文章。

---

## 六、已经配置好的东西（不用再折腾）

| 功能 | 状态 | 在哪改 |
| --- | --- | --- |
| 中文界面 | ✅ `language: zh-CN` | `_config.yml` |
| 固定短链接 | ✅ `posts/:abbrlink/` | `_config.yml` |
| 文章图片目录 | ✅ `post_asset_folder: true` | `_config.yml` |
| 站内搜索 | ✅ 本地搜索，`Ctrl+K` 唤出 | `_config.next.yml` → `local_search` |
| 目录 TOC | ✅ 侧边栏，3 级标题 | `_config.next.yml` → `toc` |
| 代码复制按钮 | ✅ | `_config.next.yml` → `codeblock.copy_button` |
| 代码超长折叠 | ✅ 超过 500px 折叠 | `_config.next.yml` → `codeblock.fold` |
| 代码语言标签 | ✅ 右上角显示 bash/python | `_config.next.yml` → `codeblock.language` |
| 阅读进度条 | ✅ 顶部细条 | `_config.next.yml` → `reading_progress` |
| 深色模式 | ✅ 侧边栏底部切换 | `_config.next.yml` → `darkmode` |
| 返回顶部（带百分比） | ✅ | `_config.next.yml` → `back2top` |
| 菜单 | ✅ 首页/归档/分类/标签/关于 | `_config.next.yml` → `menu` |

### 想改外观的三个高频位置

```yaml
# _config.next.yml

# 1) 换配色方案（Muse 单栏 / Mist 单栏 / Pisces 侧栏 / Gemini 侧栏+目录）
scheme: Gemini

# 2) 首页每页文章数
#    在 _config.yml 里：index_generator.per_page

# 3) 头像：图片放到 source/images/avatar.jpg，然后
avatar:
  url: /images/avatar.jpg
  rounded: true
```

改完 `_config.yml` 或 `_config.next.yml` 必须：

```bash
hexo clean && hexo g && hexo s
```

只改 md 文件不需要 clean，`hexo s` 会自动重载。

---

## 七、常见问题

**`hexo: command not found`**
`npm install -g hexo-cli` 重装一次。或者不用全局命令，在 blog 目录里用 `npx hexo s`。

**构建报 `YAMLException`**
配置文件缩进错了。YAML 只认空格不认 Tab，同一个 key 不能出现两次。报错信息会给出具体行号，照着改。

**push 报 `failed to push some refs`**
远程仓库不是空的（建仓库时勾了 README）。执行：

```bash
git pull --rebase origin main
git push -u origin main
```

**Actions 跑成功了但网站 404**
Settings → Pages → Source 没选 `GitHub Actions`。

**首页 404，但 `/about/`、`/search.xml` 能打开**
Hexo 在 `source/_posts/` 里一篇文章都没有时，不会生成 `index.html`，所以根目录就是 404。
本项目已放 `source/index.md` 作为兜底首页；同时把写作模板文章 `source/_posts/writing-guide.md` 恢复回来，首页就会自动变成文章列表。
以后如果要清空全部文章，保留兜底页即可，不要再删 `source/index.md`。

**改了配置网站没变化**
没有 `hexo clean`。缓存文件在 `db.json`，clean 会删掉。

**`Port 4000 has been used` / 端口被占用**
之前的 `hexo server` 没退干净，进程还在后台占着端口。这时候最坑的地方是：**页面还能打开，但用的是旧配置**，
你会以为改的配置没生效，其实是在看一个僵尸进程的旧页面。两个解法：

```bash
# 解法一：换个端口
npx hexo server -p 4001

# 解法二：找出占 4000 的进程杀掉（Windows）
netstat -ano | findstr :4000        # 最后一列就是 PID
taskkill /PID <PID> /F
```

判断是不是僵尸进程的最快方法：看浏览器里页面源码的站内链接域名，如果还是旧的，那就是没重启。

**npm install 特别慢**
换成国内镜像：

```bash
npm config set registry https://registry.npmmirror.com
```

注意：这只影响本地。仓库里提交的 `package-lock.json` 锁定的是 npm 官方源，GitHub Actions 在海外跑，不受影响，不要改动它。

**图片显示不出来**
图片必须放在 `source/_posts/文章文件名/` 这个同名目录里，且 `_config.yml` 里 `post_asset_folder: true` 和 `marked.postAsset: true` 都要是 true（已经配好了）。

---

## 八、内容红线（这条比技术重要）

这是公开仓库，全世界都能看到，包括未来给你发 offer 的人，也包括可能找你麻烦的人。所以：

**可以写：**

- 授权靶场（HTB、VulnHub、春秋云镜、CTF 题目）的完整过程
- 公开 CVE 的本地复现、POC 原理分析、打补丁前后对比
- 漏洞原理、防御方案、代码审计方法论
- 自己搭的环境、自己写的工具

**绝对不能写：**

- 任何未授权目标的真实渗透记录，哪怕只是扫了个端口
- 学校或实习单位的内网拓扑、系统截图、账号密码
- 别人系统的漏洞细节，尤其是还没修复的
- 打码不彻底的技术截图（IP、域名、Cookie、Token、真实姓名、学号）

判断标准很简单：**这段内容如果被当事人看到，会不会让你解释不清。** 会，就别发。

网站 `about` 页我加了一句声明，说明所有内容仅用于授权测试与安全研究。这句话不是免责符，但它表明了你的立场和边界，面试时也是加分项。

---

## 九、可选进阶（考完试再说，现在别碰）

- **绑定独立域名**：买域名 → DNS 加 CNAME 记录指向 `你的用户名.github.io` → 仓库 Settings → Pages → Custom domain。记得同时把 `_config.yml` 的 `url` 改成新域名，否则站内链接会错。
- **图片走 CDN**：图多了以后仓库会变大，可以把图片放图床。
- **访问统计**：NexT 支持不蒜子、LeanCloud、Google Analytics，配置在 `_config.next.yml` 的 `analytics` 段。
- **评论系统**：`_config.next.yml` → `comments`，推荐 giscus（基于 GitHub Discussions，免费无广告）。

---

## 十、现在就能做的事

1. 浏览器打开 <http://localhost:4000> 看效果（服务器正在跑）
2. 看完删掉 `source/_posts/writing-guide.md`，或者留着当模板
3. 想清楚了再执行第四节的五步上线流程

不用急着上线。**博客的价值在内容，不在配置。** 现在这套环境已经够用三年了。
