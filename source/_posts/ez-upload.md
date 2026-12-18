---
title: ez_upload —— .htaccess 配置注入与 Slash 换行符绕过
categories:
  - CTF
  - Geek2026
tags:
  - 文件上传
  - htaccess
  - WAF绕过
  - Apache
description: >-
  上传题的非常规解法：通过 .htaccess 配置局部规则配合 php filter 解码 shell，用 / 做换行符绕过指令过滤，最后 base64
  一句话木马 txt 落盘拿 shell。
abbrlink: b8e7d505
date: 2026-12-15 17:53:00
updated: 2026-12-15 18:26:00
---

## 题目概述

一道文件上传题，但常规的图片马思路走不通。突破口是 **`.htaccess` 局部配置注入**。

| 项目 | 内容 |
| --- | --- |
| 考点 | 文件上传、.htaccess、Apache 配置指令、WAF 换行符绕过 |
| 关键绕过 | `/` 作为换行符 |
| 环境 | Apache（通过报错页拿到版本号） |

<!-- more -->

## 第一步：排除常规思路

先上传最简单的木马，回显 `<` 被 ban。查资料也没找到绕法，这条路似乎走不通。

抓包看检测逻辑：

- 没有文件包含，所以图片马估计也不行
- `content-type` 是原始二进制流
- 服务端检测方式比较特殊

## 第二步：转向 .htaccess

思路：上传 `.htaccess` 配置一个局部规则，让服务器按我们的编码格式解码 shell，用到 PHP 伪协议里的 `filter`。

先探测过滤：配置指令被拦截。

![htaccess 指令被拦截](01-htaccess-blocked.png)

## 第三步：探测 Apache 版本找绕过

访问一个不存在的目录，让 Apache 报错页泄露版本号。

![Apache 版本号泄露](02-apache-version.png)

拿着版本号搜对应的绕过方法，找到资料：**用 `/` 做换行符**。

如法炮制，成功后发现 `auto_prepend_file` 也被拦截，同样用 `/` 换行符绕过，上传成功。

> **这个 trick 的原理**：Apache 解析 `.htaccess` 时把 `/` 当作换行处理，可以把一个完整的指令拆成多行，绕过基于"整行匹配"的关键字过滤。

## 第四步：base64 木马落盘

接下来只要上传一个 base64 编码后的一句话木马，后缀保存为 `.txt`：

![上传 base64 编码的木马](03-base64-shell-uploaded.png)

因为 `.htaccess` 里已经配置了用 filter 解码，`.txt` 内容会被解码成 PHP 执行。

## 第五步：拿 flag

拿到 shell 后 `ls` 根目录，发现 flag，`cat` 即可：

![cat flag](04-cat-flag.png)

## 关于官方 WP 的冗余步骤

官方 WP 好像步骤冗余了：这题并不拦后缀为 `.php` 的文件，没必要 `AddType`，直接包含一下 php 就好了，我实测跑通。

## 知识点补充：伪协议开关的影响

做题时顺带理清了两个配置：

- `allow_url_include=0`：`data://` 写一次性木马失败就是这个原因
- `allow_url_fopen` 关闭：只影响 `data` / `http` / `https` / `ftp` 等**远程拉取**协议；`file` / `php` / `zip` 不受影响
- 本地文件包含不受 `allow_url_include` 影响，它是 PHP 内部流过滤器，对本地已有流做编码转换

**htaccess 改不动 system 级别配置**，所以别指望靠它打开 `allow_url_include`。

## 复盘

1. 上传题别只盯着图片马，**先看服务端到底检查了什么**
2. **报错页泄露版本号**是找对应绕过方法的捷径
3. `/` 当换行符绕过 `.htaccess` 指令过滤，这个 trick 比较冷门，值得记
4. 官方 WP 不一定是最优解，自己实测能跑通就好
