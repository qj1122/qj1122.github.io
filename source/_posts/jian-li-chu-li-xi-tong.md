---
title: 简历处理系统
categories:
  - 2026极客
  - Web
tags:
  - XXE
  - docx
  - ZIP
  - 外部实体
description: web 中等
abbrlink: 882e7047
date: 2026-12-26 15:55:00
---

<!-- more -->

## 1. 文件结构

- 题目提示只读取文档元数据里的作者信息，并且会把结果回显
- Word 文档（`.doc` / `.docx`）本质是一个 ZIP 压缩包，里面是 XML 和资源文件
- 上传一份正常文档抓包下载，把后缀改成 `.zip` 解压，找到元数据文件 `docProps/core.xml`
- 文件里作者字段是 `<dc:creator>XXX</dc:creator>`，回显的作者信息就是它的值

## 2. XXE 注入与重新打包

- 在 `docProps/core.xml` 开头插入 DTD，定义外部实体：

```xml
<!DOCTYPE root [
    <!ENTITY xxe SYSTEM "file:///flag">
]>
```

- 把作者字段改成引用该实体：

```xml
<dc:creator>&xxe;</dc:creator>
```

- 回到解压后的目录，把里面的所有文件和文件夹重新压缩成 ZIP；不要选中外层文件夹直接压缩，否则压缩包里会多套一层目录，服务端解析路径会失败
- 压缩完再把后缀改回 `.docx` 上传，服务端解析元数据时 `&xxe;` 被替换为 `/flag` 的内容，并随作者信息一起回显
- **原理**
  - ZIP 里的 XML 仍会被服务端 XML 解析器处理
  - 开启外部实体解析且未禁用 DOCTYPE 时，`SYSTEM "file:///flag"` 会读取本地文件，并在引用实体处展开内容

拿到 flag

`SYC{c042afc0-124d-42bc-82bc-096aa5da062c}`
