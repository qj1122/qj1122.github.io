---
title: 术之尽头
categories:
  - 2026极客
  - Web
tags:
  - 文件包含
  - data伪协议
  - 软链接
  - 定时任务
description: web 困难
abbrlink: 3b4342ce
date: 2026-12-20 18:40:00
---

<!-- more -->

## 1. 信息收集

- 观察页面四张图片，什么也没有，查看源码
- 源码中四个链接是图片文件被引用了一下
- 第一个文件是这个网页的展示格式，从 `robots-page` 可以看出网站做了相关 robots 的样式并且有内容，所以可能要去 robots 相关目录下面寻找下一步的线索
- `forbidden` 有自定义的禁止访问界面，所以dirsearch工具直接扫描看状态码失效，大概率所有页面都返回 200 
- 访问 `robots.txt`，`Disallow` 的路径是 `/flllaaag.php`，`User-agent` 提示是通配符 `*`，去尝试访问

![直接访问被拦截](01-access-blocked.png)

## 2. 控制台线索

- 继续查看网页源码，发现了新的引用，查看它并把源码抓下来放到本地看
- 是用特定数字跟一个数组做异或运算并 ASCII 解码回字符，最前面的 `console.log` 把结果打印到浏览器控制台
- 打开控制台看到新的线索 `/truuuechallenge.php`，访问此文件

![异或解码源码](02-xor-source.png)

![robots.txt 与控制台线索](03-console-clue.png)

## 3. 文件包含

- 这个文件存在文件包含漏洞

![文件包含源码与 nowdoc 校验](04-nowdoc-check.png)

- php 的 nowdoc 写法 `<<<'PHP'` 开始一个 nowdoc 字符串，中间内容原样作为字符串，不解析其中变量，以 `PHP` 结束
- nowdoc 里是一句话木马 `<?php @eval($_POST['cmd']); ?>`
- 对 `file` 参数先把空格替换为 `+`，跳过前 25 个字符（`data://text/plain;base64,` 正好 25 位）再 base64 解码，跟上面一句话木马不一样就 `die("blocked")`
- 传递的是参数，没有往文件里写的函数，`include` 也是直接包含我们的参数，所以用流封装器 `data` 伪协议，写入一次性木马
- 执行 `whoami` 发现当前是 `www-data` 最低权限，再 `ls ../` 目录穿越收集信息

![data 伪协议与 whoami](05-whoami-lowpriv.png)

## 4. 找 flag

- 逐个遍历费时，先看启动配置 `start.sh` 和环境变量：`cmd=system('cat /start.sh; env; ls -la /tmp /root /home /var/www/html 2>/dev/null');`
- 在回显里直接找 flag 相关的信息，最终在 `/tmp` 下发现了 flag，直接 `cat` 因为需要 root 权限被拒绝，所以接下来需要提权

![start.sh、环境变量与目录回显](06-find-flag-in-tmp.png)

![ls -la /tmp](07-startsh-cron.png)

![ls -la /tmp 回显](08-cron-detail.png)

- `start.sh` 中藏着后台定时任务：系统以 root 身份每隔几秒自动把某个目录中的文件复制到公开目录并放开权限

![定时任务：创建目录与权限](10-cron-copy-rule.png)

![定时任务：循环复制](11-cron-copy-detail.png)

- 把 `/tmp` 跟 `/var/www/html` 的目录拉下来看：对 flag 没有读写权限，但对 `primary` 有完整读写权限，突破口是 `primary`

![目录权限](09-file-permission.png)

## 5. 软链接提权

- 在 `primary` 里建软链接和 `-L` 文件

![创建软链接和 -L 文件](12-symlink-created.png)

- `ln -sf` 创建软链接，类似快捷方式，让它指向目标文件 `/tmp/flag`，`-f` 强制覆盖
- `/var/www/html/primary/zzflag`：在可写目录 `primary` 里生成一个叫 `zzflag` 的快捷方式
- `touch /var/www/html/primary/-L` 创建空文件，名为 `-L`，为了后续列出所有目录时这个文件名会被当成命令
- `ls -la /var/www/html/primary` 最终检查文件是否建好
- `-p` 复制时不跟随软链接，但用了通配符 `*`，Linux 会把通配符展开成目录里的所有文件名并按字母排序，所以 `-L` 会排在 `zzflag` 前面
- `-L` 代表强制跟随软链接，跟 `-p` 冲突，后面的条件覆盖前面的，软链接成立
- 等待定时任务触发，读取复制出来的文件，其中就有 flag

![拿到 flag](13-flag-via-symlink.png)

`SYC{8e2d7f7e-5e19-4076-8304-8445ed3b8a17}`
