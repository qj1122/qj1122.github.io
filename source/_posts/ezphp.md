---
title: ezphp —— PHP 宽松比较、八进制绕过与 base64 流写入马
categories:
  - CTF
  - Geek2026
tags:
  - PHP
  - 伪协议
  - base64
  - 反序列化
description: '一道 PHP 综合题，前半段考弱类型比较与进制绕过，后半段考 php://filter 配合 base64 解码绕过 exit 前缀写马。'
abbrlink: a0c430da
date: 2026-12-14 14:48:00
updated: 2026-12-14 15:37:00
---

## 题目概述

题目分两段：先绕过一串数字比较，再利用文件写入点拿 shell。考点是 PHP 弱类型比较、进制表示和 `php://filter` 伪协议。

| 项目 | 内容 |
| --- | --- |
| 考点 | PHP 宽松比较、八进制、php://filter、base64 写马 |
| 环境 | PHP 7 及以下（宽松比较行为与高版本不同） |
| Flag | 成功写入木马后 cat 获得 |

<!-- more -->

## 第一部分：绕过 `num` 的比较

读源码，条件依次是：

```
1. 参数名 num
2. num 必须是 string
3. num 不能宽松等于 411413
4. num 不能含字母、不能含点号
5. 最终 intval(num) 必须严格等于 411413
```

逐个分析约束：`411413.01` 有点号被禁；科学计数法含字母 `e` 被禁；进制转换前缀大多以 `0` 开头，可以在前面加空格绕过宽松比较。

### 为什么空格方案失败了

尝试传 `411413 0`（用空格让 num 变成字符串绕过 `==`，指望 `intval` 截断空格），失败。回显说明卡在宽松比较那一步。

查资料后定位到版本差异：**PHP 7 及以下，`"411413 0" == 411413` 会把开头那一段抽出来比较**，结果相等，于是被拦。

### 八进制绕过

换成八进制表示 `411413`，既没有字母也没有点号，成功绕过：

![八进制 payload 绕过成功](01-octal-bypass.png)

## 第二部分：绕过 `<?php exit; ?>` 写马

接着是一个文件写入点：

```
GET:  filename
POST: content
写入内容 = "<?php exit; ?>" + content
```

`exit` 是终止语句，执行到它脚本就停，后面的代码不会执行。要绕过这个前缀。

### 思路：让前缀在解码中失效

用 `php://filter` 的 base64 解码过滤器写文件：

```
php://filter/write=convert.base64-decode/resource=shell.php
```

原理是：`<?php exit; ?>` 里的特殊符号在 base64 解码时会被丢弃，只剩 `phpexit` 七个字符，前缀因此失效。

### 补位的关键细节

base64 解码要求长度是 **4 的倍数**。`phpexit` 是 7 位，会把我后面的 payload 一起吃进来。所以要在 payload 前面**补一个任意字符**，凑够位数让它去吃掉。

![base64 编码木马并补位](02-base64-payload.png)

### 本地安全软件踩坑

用 `php://filter` 伪协议时，本地安全软件（火绒）会拦截明文 HTTP 请求里的 `php://`，改用 HTTPS 把明文加密才行——即使关掉火绒后仍需要 HTTPS，可能是规则没完全卸载。

![filter 伪协议请求](03-filter-protocol.png)

![成功拿到 flag](04-get-flag.png)

## 顺手复习：Session 与 Cookie

写入点里用到了 session，这里补个知识点：

> Cookie 在客户端，Session 在服务端，两者成对出现。客户端发 Cookie，服务端拿它去查数据库，查到对应记录就返回正确页面。

## 复盘

1. **PHP 弱类型比较有版本差异**，同一 payload 在不同版本结果可能相反，做题前先确认版本
2. **`php://filter` + base64 是绕过 `exit` 前缀写马的经典组合**，记住 `phpexit` 七位需要补位
3. **本地安全软件会干扰流量**，遇到"理论上该通但就是不通"时，先怀疑中间设备
