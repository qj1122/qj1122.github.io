---
title: 保卫玉米
categories:
  - CTF
  - Geek2026
tags:
  - HTTP
  - 抓包
  - User-Agent
description: 一道网页小游戏题，卡点都在请求上：路径参数、POST body、User-Agent 和发包时机。
abbrlink: a38ec34d
date: 2026-12-20 17:05:00
---

题目是个"保卫玉米"的网页小游戏，目标是打爆爆米花机、保住玉米。看着像点击游戏，实际上 flag 都在请求里。

<!-- more -->

## 1. counter 指请求路径

页面里有个 `counter` 参数。一开始容易当成计数器，但在 HTTP 请求的语境里，counter 指的是请求路径：

- `counter=/` 就是向服务器根路径发请求
- 所以直接在 URL 后面拼 `/name=cornguard`
- 如果路由在根下的子目录里，比如 counter 是 `/admin`，就写成 `/admin?name=cornguard`

## 2. join 页面

跳到 join 页面后，提示用 POST 发送，body 带 `action=join`。

按提示改完请求头还是失败。我往里面加了一堆不在请求头规范里的字段，还把 `locked` 改成了 `unlocked`。

回去重新读题里那句英文：`current_device` 指当前设备，现在是 general browser（普通浏览器），题目要的是玉米终端。所以要改的是 `User-Agent`，不是自己瞎加的那些字段。

## 3. wave3 发包

最后一关类似"乌龟赛跑"。先抓了个包，看到 `damage=35` 和 `wave` 字段，就点两下抓 `wave3` 的包，把 `damage` 改成大数值发出去。

第一次返回了一串编码，看着像十六进制，按 Unicode 解不出来，应该是时机错了——包得在计时结束前发出去。

![wave3 抓包，改 damage](01-wave3-damage-tamper.png)

手快一点，在计时结束前把改好的包发出去，flag 直接返回：

![拿到 flag](02-flag-acquired.png)

`SYC{Luckily_th3_c0rn_didnt_turn_into_p0pc0rn}`
