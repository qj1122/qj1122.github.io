---
title: ez_phar —— TAR 格式 Phar 反序列化与条件竞争
categories:
  - CTF
  - Geek2026
tags:
  - phar反序列化
  - 条件竞争
  - POP链
  - polyglot
description: >-
  上传 gif 但题目暗示 phar：www.zip 源码泄露 → 条件竞争 → TAR 格式 phar 绕过 WAF 关键字 → phar
  伪协议触发反序列化写马。
abbrlink: 50217b75
date: 2026-12-16 23:13:00
updated: 2026-12-16 23:13:00
---

## 题目概述

图片上传点，直接传 shell.php 被拦（只允许 gif）。题目标题又点名 phar，几种线索对不上，只能靠 `dirsearch` 扫。

| 项目 | 内容 |
| --- | --- |
| 考点 | phar 反序列化、条件竞争、polyglot 复合文件、WAF 关键字绕过 |
| 关键发现 | `www.zip` 源码泄露 |
| Flag | `SYC{3154eac3-a12e-4972-8704-5e7c383d1fb0}` |

<!-- more -->

## 第一步：源码泄露

扫描发现 `www.zip`，拉到本地审计。两个关键 class：

**上传校验逻辑：**

1. 校验文件前三个字节是不是 gif
2. `uniqid` 打时间戳 + 哈希重命名
3. 后缀改为 gif 落盘
4. **落盘后再检查**：`getimagesize` 发现不是图片、宽高过大，都会在半秒后删除

> 第 4 步创造了**条件竞争**窗口：上传成功到被删之间有半秒。

**第二个 class 是 POP 链：**

- 把 `cache` 对象的属性赋值为 `filedriver` 对象
- 触发 `file_put_contents`，把内容写入指定目录
- 但没有反序列化入口 → 用 **phar 伪协议**触发

整体思路：**上传 gif+phar 复合文件 → phar 伪协议触发反序列化 → POP 链写 webshell 到网站目录**。

## 第二步：构造 polyglot，绕过 WAF

第一版用标准 phar 上传，被拦。多次尝试发现 WAF 匹配的关键字是：

```
<?php __HALT_COMPILER(); ?>
```

但 phar 解析时是**字面量精准匹配**，无法变形绕过——改了就不是合法 phar 了。

所以换一种 phar 格式：

| 格式 | 是否含 `<?php __HALT_COMPILER(); ?>` |
| --- | --- |
| 标准 phar | 含，被拦 |
| **TAR phar** | **不含，可用** |
| ZIP phar | 备选 |

> 这是本题最关键的知识点：**phar 不止一种封装格式**。当 WAF 死盯 `__HALT_COMPILER()` 时，TAR 格式是绕过思路。

## 第三步：触发

构建完成，生成 `shell.gif` 上传，在网页源码里找到新文件名。在 index 文件下用 phar 伪协议访问：

```
phar:///path/to/shell.gif
```

**页面会显示读取失败**，这是正常的——但文件的 metadata 部分已经被反序列化，触发了写入函数，往 `/uploads` 下写进木马。

![phar 伪协议触发反序列化](01-phar-trigger.png)

## 第四步：拿 flag

访问木马，拿到 flag：

```
SYC{3154eac3-a12e-4972-8704-5e7c383d1fb0}
```

## 复盘

1. **题目标题是最好的提示**，叫 phar 就往 phar 方向想，别被上传点带偏
2. **源码泄露靠目录扫描**，www.zip / .git / backup 都是常见目标
3. **"落盘后再删除"= 条件竞争**，半秒窗口足够打
4. **phar 有三种格式**，WAF 盯 `__HALT_COMPILER()` 时换 TAR
5. **phar 触发时页面报错不代表失败**，反序列化在解析阶段就发生了
