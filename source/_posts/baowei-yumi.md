---
title: 保卫玉米
categories:
  - 2026极客
  - Web
tags:
  - HTTP
  - 抓包
  - User-Agent
description: web 简单
abbrlink: a38ec34d
date: 2026-12-20 17:05:00
---


<!-- more -->

## 1. 首页
- `counter` 在http请求语境下意为路径
- `counter=/` 就是向服务器根路径发请求
- 如果路由在根下的子目录里，比如 counter 是 `/admin`，就写成 `/admin?name=cornguard`

## 2. join 页面

- 跳到 join 页面后，提示用 POST 发送，body 带 `action=join`。
- 尝试为请求头添加提示中的字段并将 `locked` 改为 `unlocked`，失败。
- 重新审题，`current_device` 为当前设备，是普通网页（`general browser`），而需要的设备是玉米终端（`corn_terminal`），所以我们要把受检查的终端（即`user-agent`）改成玉米终端。

## 3. wave3 发包

- 抓包看到 `damage=35` 和 `wave` 字段，就先过前两关抓 `wave3` 的包，把 `damage` 改成大数值发送。
- 返回了一串编码，按 Unicode 解得失败信息，时机错误——包得在计时结束前发送。

![wave3 抓包，改 damage](01-wave3-damage-tamper.png)

拿到flag

![拿到 flag](02-flag-acquired.png)

`SYC{Luckily_th3_c0rn_didnt_turn_int0_p0pc0rn}`
