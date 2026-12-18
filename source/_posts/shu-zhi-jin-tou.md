---
title: 术之尽头 —— 从文件包含到定时任务提权的完整链
categories:
  - CTF
  - Geek2026
tags:
  - 文件包含
  - data伪协议
  - Linux提权
  - 软链接
  - 定时任务
description: >-
  一道链路很长的题：robots 线索 → 控制台解码 → 文件包含 → data 伪协议写马 → 读 start.sh 发现 root 定时任务 → 软链接
  + 通配符参数提权读 flag。
abbrlink: 3b4342ce
date: 2026-12-14 20:28:00
updated: 2026-12-14 23:06:00
---

## 题目概述

页面只有四张图，但源码里藏了整条利用链。这道题的难点不在单个漏洞，而在于**线索藏得很碎**，需要一路顺着走。

| 项目 | 内容 |
| --- | --- |
| 考点 | 信息收集、JS 异或解码、文件包含、data 伪协议、Linux 定时任务提权、软链接 |
| 关键命令 | `cat /start.sh; env; ls -la /tmp /root /home /var/www/html` |
| Flag | /tmp 下，需要 root 权限读取 |

<!-- more -->

## 第一阶段：信息收集

观察页面四张图片，查看源码：

- 后四个引用是图片文件
- 第一个文件是页面展示格式；从 `robots-page` 能看出网站做了 robots 样式且**有内容**，暗示要去 robots 相关目录找线索
- 存在自定义的禁止访问界面

用 `dirsearch` 扫描，访问 `robots.txt`：

```
Disallow: /flllaaag.php
User-agent: *
```

直接访问 `/flllaaag.php`，被拦截。

![直接访问被拦截](01-access-blocked.png)

## 第二阶段：从源码里挖出控制台线索

继续看网页源码，发现一个新的引用文件。抓下来本地分析：里面用特定数字跟数组做**异或运算再 ASCII 解码**，最前面的 `console.log` 会把结果打印到浏览器控制台。

![异或解码脚本源码](02-xor-source.png)

打开控制台，看到新线索，指向一个存在**文件包含漏洞**的文件。

![控制台输出的线索](03-console-clue.png)

## 第三阶段：文件包含 + data 伪协议

被包含的文件用了 PHP nowdoc 写法：

```php
<?php
$code = <<<'PHP'
...
PHP;
```

> nowdoc：`<<<'PHP'` 开始，中间内容**原样作为字符串**，不解析变量，以 `PHP` 结尾。

校验逻辑是：对 `file` 参数内容做空格→加号替换，取前 25 个字符 base64 解码，若与给定木马不一致就 `die`。

关键点：**这里传的是参数，没有写文件的函数，include 也是直接包含参数**。所以用 `data:` 伪协议传一次性木马，让 include 去执行它。

![whoami 显示低权限](05-whoami-lowpriv.png)

> 顺带一提：这里也必须走 HTTPS，原因和上一题一样，本地安全软件会拦明文里的伪协议关键字。

## 第四阶段：信息收集找到 flag 位置

一条条翻目录不现实，直接一把梭：

```bash
cmd=system('cat /start.sh;  env; ls -la /tmp /root /home /var/www/html 2>/dev/null');
```

在回显里搜 flag 相关信息，最终在 `/tmp` 下发现 flag。`cat` 被拒绝——需要 root 权限，进入提权阶段。

![在 tmp 发现 flag 但无权限](06-find-flag-in-tmp.png)

## 第五阶段：读 start.sh，发现 root 定时任务

`start.sh` 里藏着后台定时任务：**系统以 root 身份，每隔几秒把某个目录的文件复制到公开目录并放开权限**。

![start.sh 中的定时任务](07-startsh-cron.png)

![定时任务细节](08-cron-detail.png)

## 第六阶段：突破口是 primary 目录

把 tmp 和 `/var/www/html` 拉下来对比：

- 对 `flag` 没有读写权限
- 对 `primary` 有完整读写权限

突破口就是 `primary`。

![目录权限对比](09-file-permission.png)

`start.sh` 中的定时任务复制规则：

![定时任务复制规则](10-cron-copy-rule.png)

![复制规则细节](11-cron-copy-detail.png)

## 第七阶段：软链接 + `-L` 通配符参数

在 `primary` 里建软链接和特殊文件：

```bash
ln -sf /flag /var/www/html/primary/zzflag
touch /var/www/html/primary/-L
```

逐条解释：

- `ln -sf` 创建软链接（类似快捷方式）指向 flag，`-f` 强制覆盖
- `/var/www/html/primary/zzflag`：在可写目录里生成名为 `zzflag` 的快捷方式
- **`touch .../ -L`**：创建空文件，文件名叫 `-L`。这是为了让它在后续 `ls` 输出里被当成命令参数
- `ls -la /var/www/html/primary`：确认文件建好

![创建软链接和 -L 文件](12-symlink-created.png)

核心 trick 在通配符展开顺序：

> `cp -p ... *` 里的 `-p` 表示复制时不跟随软链接。但 shell 先把 `*` 展开成目录里所有文件名，**按字母排序**，所以 `-L` 排在 `zzflag` 前面。于是 `-L` 被当成 cp 的参数（强制跟随软链接），跟前面的 `-p` 冲突，**后面的参数覆盖前面的**，软链接生效。

等待定时任务触发，读复制出来的文件，flag 到手。

![通过软链接读到 flag](13-flag-via-symlink.png)

## 复盘

这条链的价值在于每个环节都是真实环境里会遇到的：

1. **robots.txt 是信息收集第一站**，别只扫目录
2. **前端 JS 里的计算逻辑要在控制台跑**，很多线索藏在 console.log
3. **文件包含 + data 伪协议**是"有 include 无写文件函数"时的标准解法
4. **定时任务提权**核心是找一个"可控输入 + 高权限执行"的组合
5. **通配符参数注入**（`-L` 文件名）是很隐蔽的一招，记住排序规则是关键
