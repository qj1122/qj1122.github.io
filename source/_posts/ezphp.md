---
title: ezphp
categories:
  - 2026极客
  - Web
tags:
  - PHP
  - 伪协议
  - base64
description: web 中等
abbrlink: a0c430da
date: 2026-12-20 18:00:00
---

<!-- more -->

## 1. 看源码

- 参数名为 `num`
- `num` 得是 string
- `num` 不能宽松等于 `411413`
- `num` 里面不能含字母和点号
- `\` 表示一个反斜杠，`/./` 匹配任意一个字符，`/\./` 才是匹配一个点号
- `strpos` 返回 2 时取反成 false 不 die；返回 0（在首位）或没找到时取反成 true，然后 die
- 最后要求 `num` 转整数后严格等于 `411413`

## 2. 绕过比较

- 不能有点号，所以 `411413.01` 不行
- 禁字母，所以科学计数法不行，纯字母截断也不行
- 进制转换绕过可行，但进制前缀大多以 `0` 开头，得想办法在前面加个空格绕过去
- 试 `411413 0`，用空格把 `num` 变成字符串绕过宽松比较，让 `intval` 去截断空格，失败；看回显是死在宽松比较那步，查资料是 PHP 7 及以下会把开头那一段直接抽出来比
- 试八进制 `num=01443425`，成功

![八进制绕过](01-octal-bypass.png)

## 3. 写马

- 要 GET 传 `filename`、POST 传 `content`，猜是写马
- 两个参数都只能是字符串
- 写入的内容会被强制加上前缀 `<?php exit; ?>`，`exit` 是终止语句，执行到它脚本就停，后面的代码不执行
- 用 php 流封装器（伪协议）`php://filter/write=convert.base64-decode/resource=shell.php`，落盘时 base64 解码，前缀里的特殊符号被删掉就失效了
- 所有处理文件的函数（`file_put_contents`、`fopen`、`readfile`）都走流，这就是伪协议的运行逻辑
- base64 解码要求长度是 4 的倍数，前缀删完剩下 `phpexit` 七位，会把后面的内容连带吃进来，所以得补一个任意字符让它去吃
- 木马编码后在前面加一个字母
- 顺手复习 session：session 和 cookie 成对出现，一个在客户端一个在服务端；发送 cookie 后服务器去数据库里查，有对应记录就返回正确网页

![base64 编码木马并补位](02-base64-payload.png)

- 本地安全软件会拦 `php://` 的 HTTP 请求，换成 HTTPS 才发出去，卡了半天

![php://filter 写入](03-filter-protocol.png)

- 成功拿到 flag

![拿到 flag](04-get-flag.png)

`SYC{Y0u_have_alr3ady_g0tten_started_w1th_PHP}`
