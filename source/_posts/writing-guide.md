---
title: 这篇不是笔记，是写作模板（先看这篇）
categories:
  - 使用说明
tags:
  - Hexo
  - 写作模板
description: 一篇可以直接复制粘贴的 Writeup 模板，顺便演示代码块、表格、提示块、目录该怎么写。
abbrlink: ad1e6d11
date: 2026-12-11 22:10:00
updated: 2026-12-11 22:10:00
---

这篇文章有三个作用：**演示这套博客能渲染什么**、**给你一份能直接复制的 Writeup 模板**、**顺手把常用命令记在这里**。

看完把这篇删掉也行，它的正文骨架值得留着。

<!-- more -->

## 一、开一篇新笔记的正确姿势

在博客根目录执行：

```bash
hexo new "SQL注入-联合查询绕过WAF"
```

Hexo 会做三件事：

1. 在 `source/_posts/` 下生成 `SQL注入-联合查询绕过WAF.md`
2. 因为开了 `post_asset_folder`，同时生成一个同名文件夹放图片
3. 自动填好 front-matter 和当前时间

> 建议文件名统一成 `分类-主题.md`，比如 `sqli-union-bypass-waf.md`。中文名不影响访问，
> 但纯英文文件名在终端里 tab 补全时更省事，Git 也不会出现编码乱码。

### front-matter 字段说明

```yaml
---
title: 标题（必填）
date: 2026-12-11 22:10:00      # 文章时间，首页排序按这个
updated: 2026-12-11 22:10:00   # 更新时间，改过就手动改一下
categories:                     # 分类，建议只给一个，形成稳定的栏目
  - Web安全
tags:                           # 标签，可以给多个，用来横向串联
  - SQL注入
  - WAF绕过
description: 一句话摘要，会显示在首页和搜索结果里
---
```

`<!-- more -->` 是摘要分隔符，写在这行之前的内容会作为首页预览，后面的内容收进"阅读全文"。

## 二、代码块

行内代码用反引号：`nmap -sV 10.10.10.1`。

多行代码用三个反引号加语言名，右上角会自动显示语言并带复制按钮：

```bash
# 信息收集
nmap -sC -sV -p- --min-rate 2000 -oA scan/full 10.10.10.10
```

```python
#!/usr/bin/env python3
# 一个最小的反弹 shell 接收端，打靶场时经常要临时起一个
import socket

HOST, PORT = "0.0.0.0", 443

with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    s.bind((HOST, PORT))
    s.listen(1)
    print(f"[*] listening on {HOST}:{PORT}")
    conn, addr = s.accept()
    print(f"[+] connection from {addr[0]}:{addr[1]}")
    while True:
        cmd = input("$ ")
        if cmd.strip() in ("exit", "quit"):
            conn.sendall(b"exit\n")
            break
        conn.sendall(cmd.encode() + b"\n")
        print(conn.recv(65535).decode(errors="replace"), end="")
```

```http
POST /login.php HTTP/1.1
Host: target.local
Content-Type: application/x-www-form-urlencoded

username=admin'-- -&password=x
```

## 三、表格

靶场机器的信息表，开篇先记一遍，后面写起来不用回翻：

| 项目 | 值 |
| --- | --- |
| 目标 IP | `10.10.10.10` |
| 开放端口 | 22 / 80 / 8080 |
| 系统 | Ubuntu 20.04 |
| 初始立足点 | Tomcat 弱口令 → WAR 部署 |
| 提权方式 | sudo 配置错误（`NOPASSWD: /usr/bin/find`） |
| 难度 | Medium |

## 四、提示块

用 `>` 引用块做强调，写笔记时用来标注坑点和边界条件：

> **注意**：这里记录的所有操作都在本地虚拟机或授权靶场内完成。
> 任何未授权的真实目标测试都属于违法行为，不要往这个博客里写。

也可以用来记"当时想错了"的地方，这类内容比正确步骤更有价值：

> **踩坑记录**：一开始以为是 SQL 注入，手工测了半小时没反应，
> 后来发现是布尔盲注而且在 `User-Agent` 头里，`sqlmap -p` 要手动指定 header。

## 五、图片

把截图拖进 `source/_posts/文章同名文件夹/`，然后这样引用：

```markdown
![登录页面报错信息](login-error.png)
```

`post_asset_folder` + `marked.postAsset` 已开启，图片会自动定位到文章目录，不用写路径。

## 六、可复制的 Writeup 骨架

新建笔记时，把下面这段整个粘进去，然后填空：

```markdown
---
title: 题目名
categories:
  - 2026极客
  - Web
tags:
  - Web
description: web 简单
---

<!-- more -->

## 1. 源码信息 / 页面名

- 一句话一条，只记实际操作和结论
- 失败尝试也压成一条：试 `XX`，失败；原因 XX

![截图说明](截图.png)

## 2. 绕过分析 / 下一步

- ...

- **原理**
  - 需要补背景或原理时用两级缩进子 bullet，不另开小节

拿到 flag

![拿到 flag](flag.png)

`flag{...}`
```

写法要求：

- `description` 只写「方向 难度」，如 `web 简单`
- 正文不写导语，直接 `<!-- more -->` 后按阶段分节；标题用概括词（`源码信息`、`绕过分析`、`写马`），不用口语，不写「第几关」「第一关」这类序号标题
- 每节用短 bullet，一条一句话；不写「考点」「复盘」「总结」这类小节
- 整理笔记时保留原文的全部步骤、脚本、payload、失败尝试和观察，可以改措辞，不能压缩删掉
- 说错话、走错路的尝试压成一条留着，不要删光
- 要补原理或背景时，用 `- **原理**` 主条 + 缩进子 bullet，不另开小节
- 用词书面、准确（「卡了很久」而不是「卡了半天」），能推出结论就直接写出来
- flag 单独一行反引号

## 七、本地预览与发布

```bash
# 本地预览（改完文件会自动刷新，不用重启）
hexo s

# 清理缓存 + 重新生成，改了配置后必须做
hexo clean && hexo g

# 发布：直接推源码，GitHub Actions 会自动构建上线
git add .
git commit -m "post: sql injection union bypass"
git push
```

`hexo s` 起来后浏览器打开 <http://localhost:4000> 看效果。**推上去以后大约 1 分钟**网站就会更新。

## 八、常用命令速查

| 命令 | 作用 |
| --- | --- |
| `hexo new "标题"` | 新建文章 |
| `hexo new draft "标题"` | 新建草稿（不会发布） |
| `hexo s` | 本地预览，默认 4000 端口 |
| `hexo g` | 生成静态文件到 `public/` |
| `hexo clean` | 清空 `public/` 和缓存 |
| `hexo clean && hexo g && hexo s` | 改配置后的标准三连 |
