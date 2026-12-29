---
title: xss.haozi.me 靶场
categories:
  - 2026极客
  - Web
tags:
  - XSS
  - 靶场
description: web 靶场
abbrlink: 0abbfa1e
date: 2026-12-27 20:20:00
---

<!-- more -->

## 1. 无过滤

- 输入原样拼进 `<div>`
- payload：`<script>alert(1)</script>`

![第一关](01-level1.png)

## 2. textarea 逃逸

- 输入位于 `<textarea>` 内，内容按纯文本处理
- 用 `</textarea>` 提前闭合，后面自带的 `</textarea>` 被浏览器容错忽略
- payload：`</textarea><script>alert(1)</script>`

![第二关](02-level2.png)

## 3. 属性逃逸

- 输入位于 `<input>` 的 `value` 属性内
- 用 `">` 提前闭合属性与标签，再接 `<script>`
- payload：`"><script>alert(1)</script>`

![第三关](03-level3.png)

## 4. 过滤括号

- 过滤 `/[()]/g`：`[]` 为字符集合，匹配其中任意一个字符，`g` 表示全局匹配，输入中的圆括号被删
- 绕过方法：
  - 反引号调用：`` alert`1` `` 等效于圆括号调用函数
  - HTML 实体编码：正则匹配的是字面量圆括号，事件属性中的 `&#40;`、`&#41;` 在解析属性时还原为 `(`、`)`
  - `throw` + `window.onerror`：主动抛出异常，由 `window.onerror` 接收
- 实测反引号与实体编码均成功；`window.onerror=alert;throw 1` 返回 `Uncaught 1`，未触发弹窗，浏览器行为存在差异
- payload：`<img src=null onerror="alert&#40;1&#41;">`

![第四关](04-level4.png)

## 5. 过滤括号与反引号

- 在第四关基础上把反引号也加入过滤字符集，反引号调用失效
- HTML 实体编码不依赖被禁字符，仍然有效，与第四关第二种方法相同
- payload：`<img src=null onerror="alert&#40;1&#41;">`

![第五关](05-level5.png)

## 6. 注释闭合

- 服务端删除输入中的 `-->`，再拼接成 `<!-- ${input} -->`，把输入限制在注释内
- HTML5 允许使用 `--!>` 闭合注释，删除规则匹配不到该形式
- payload：`--!><script>alert(1)</script>`

![第六关](06-level6.png)

## 7. 过滤事件属性

- 过滤 `/auto|on.*=|>/ig`，命中后替换为 `_`：`auto`、`on` 开头后接任意非换行字符到 `=`、以及 `>`
- 页面模板为 `<input value=1 ${input} type="text">`，输入位于标签内的属性区，且 `>` 被过滤，无法引入新标签
- 页面加载自动触发需要事件属性，两类路径分别受限：
  - `onfocus` + `autofocus`：`auto` 被过滤
  - `onerror`：可用，但 `type="text"` 的文本框不加载资源，无法触发
- 先写 `type="image"` 覆盖后面的 `type="text"`，再用加载失败的图片触发 `onerror`；同名属性以第一次出现为准
- 正则的 `.` 不匹配换行，`onerror` 与 `=` 之间插入换行即可避开 `on.*=`，HTML 属性名与等号之间允许换行
- payload：

```text
type="image" src=null onerror
=alert(1)
```

![第七关](07-level7.png)

## 8. 过滤标签

- 过滤 `/<\/?[^>]+>/gi`，匹配任意开闭标签
- 输入中不能出现 `>`，否则整段被匹配删除；payload 不写标签结尾的 `>`
- 模板为 `<article>${input}</article>`，借用后面 `</article>` 的 `>` 结束 `img` 标签
- 无引号属性值遇到空格、换行或 `>` 才算结束，所以事件代码加引号可以，在属性值后打空格也可以
- **原理**
  - `<` 为标签开头，`\/?` 表示 `/` 出现 0 或 1 次，因此 `<` 与 `</` 都能匹配
  - `[^>]+` 匹配一个或多个非 `>` 字符，覆盖标签名与属性，最后以 `>` 结束
- payload：`<img src=null onerror="alert(1)"`

![正则拆解](08-tag-regex.png)

![第八关](09-level8.png)

## 9. style 标签逃逸

- 过滤 `</style>`，将其替换为注释 `/* 坏人 */`，限制闭合 `style`
- 模板为 `<style>${src}</style>`，输入处于 CSS 上下文
- HTML5 允许结束标签名与 `>` 之间插入空格或换行，写成 `</style >` 不再命中正则，仍被浏览器当作 `style` 的结束标签
- payload：`</style ><script>alert(1)</script>`

![第九关](10-level9.png)

## 10. 域名前缀校验

- `.test` 是正则表达式对象的方法，用来测试字符串是否符合正则规则；这关用它限制输入的域名，但没有限制域名后面跟着的东西，依旧可以提前闭合逃逸
- 用 `/^https?:\/\/www\.segmentfault\.com/` 对输入做 `test`，通过后拼接为 `<script src="${input}"></script>`
- 提前闭合 `src` 属性并结束当前标签，再接新的 `script`
- payload：`http://www.segmentfault.com"></script><script>alert(1)</script>`

![第十关](11-level10.png)

## 11. escapeHtml 与域名校验

- 在第十关基础上增加 `escapeHtml`，转义 `& < > " '`
- 转义不影响 URL 中的 `@ . ? #` 等字符，前缀仍能通过域名正则
- 站点自身的 `/j.js` 中有 `alert(1)`，可直接引用
- 绕过方法：
  - 子域名后缀：域名从右往左解析，主机写成 `www.segmentfault.com.haozi.me`，实际请求的是 `haozi.me` 的 `/j.js`
  - `@` 用户信息：`@` 前是 userinfo，后面才是主机
- 实测 `http://` 失败：在 HTTPS 页面中加载 HTTP 的 `<script>` 属于主动混合内容（Active Mixed Content），现代 Chrome、Edge、Firefox 都会直接阻止；`@` 形式也因为同样的原因失败
- `www.segmentfault.com.xss.haozi.me` 失败：回退时会命中 `xss.haozi.me` 这个显式节点，无法通过泛解析到靶场服务器，所以要把子域名先弄干净再进行后缀绕过
- 成功 payload：`https://www.segmentfault.com.haozi.me/j.js`

![第十一关](12-level11.png)

## 12. toUpperCase

- 服务端只做 `toUpperCase()`，没有过滤
- 标签名、属性名不区分大小写，转大写不影响 HTML 解析
- JavaScript 区分大小写，`alert` 变为 `ALERT` 后报错
- `<script>` 内是原始文本，不解析 HTML 实体；事件属性中的字符实体会在解析属性时还原
- 用数字实体写函数名，避开大写：`<img src=null onerror=&#x61;&#x6c;&#x65;&#x72;&#x74;(1)>`
- 另一种绕过是 SVG 命名空间，包在 `<svg>` 里的 `<script>` 会解码实体

![第十二关](13-level12.png)

## 13. 过滤 script

- 先删除 `script`（`/ig`），再转大写
- 事件属性不含 `script` 关键字，不受影响
- 沿用第十二关的实体编码，`onerror` 与实体字符都不受大小写转换影响
- payload：`<img src=null onerror=&#x61;&#x6c;&#x65;&#x72;&#x74;(1)>`

![第十三关](14-level13.png)

## 14. 单行注释

- 删除输入中的 `"` 与 `'`，再拼接为 `<script>// alert('${input}')</script>`
- 引号被删，无法闭合字符串
- 模板前缀 `//` 把输入所在行注释掉，`//` 只作用于当前行，输入换行后下一行成为独立语句，`alert(1)` 直接执行
- 尾部自带的 `')` 用行首的 `-->` 注释掉
- **原理**
  - `-->` 出现在行首（前面只有空白或换行）时等同于单行注释符，把该行剩余内容全部注释
- payload：`\nalert(1)\n-->`

![第十四关](15-level14.png)

## 15. 过滤字母开头的标签

- 过滤 `/<([a-zA-Z])/g`，在 `<` 后的字母前插入 `_`，再转大写，标签名变为 `<_SCRIPT` 一类，不再是有效标签
- `toUpperCase()` 按 Unicode 映射，不在 `[a-zA-Z]` 内的字符也会转换成大写字母
- 特殊字符 `ſ`（U+017F，拉丁小写长 s）不在 ASCII 字母范围，绕过正则后经 `toUpperCase()` 变为 `S`
- `<ſcript src="...">` 转大写后恢复为合法标签，引用站点的 `/j.js` 执行 `alert(1)`
- 尝试 `< img>` 在 `<` 后加空格，标签无法解析，失败
- `/j.js` 可做 URL 编码，避免路径部分被识别为异常
- payload：`<ſcript src="https://xss.haozi.me/j.js"></script>`

![第十五关](16-level15.png)

## 16. escapeHtml 与属性上下文

- `escapeHtml` 转义 `& < > " '`，再拼进 `<img src onerror="console.error('${input}')">`
- 转义在服务端完成，但输入最终落在 HTML 属性值中：HTML 解析器先解码属性值里的 `&#39;` 等实体，再交给 JS 引擎
- `'` 的实体编码在属性上下文会被还原；`< >` 还原后只是属性值里的普通字符，无法构造新标签
- 用 `');` 闭合 `console.error` 的字符串并结束语句，接 `alert(1)`，最后用 `//` 注释尾部多余的 `')`
- payload：`');alert(1)//`

![第十六关](17-level16.png)

## 17. window.data

- 服务端没有任何过滤，输入原样放进 `<script>` 中的 `window.data = ${input}`
- payload：`alert(1)`

![第十七关](18-level17.png)

## 18. escapeJS

- 对 `\ ' " / & < >` 及换行、回车、制表等控制字符做转义，再拼进 `<script>` 中的 `javascript:console.log(...)` 并动态创建链接点击
- JS 字符串中，`\` 后跟普通字符按转义序列处理，JS 引擎会消耗 `\`，只保留后面的字符本身
- 单引号包裹的字符串中双引号无需转义，JS 引擎处理后输出的仍是 `"`
- JS 引擎会自动处理转义，处理不了的是 HTML 编码，这一关的转义没有形成有效拦截

![第十八关](19-level18.png)

## 19. 转义单引号

- `escape` 只把 `'` 替换为 `\'`，没有先转义 `\` 本身
- 模板为 `<script>console.log('${input}')</script>`
- 输入 `\'`：替换后变为 `\\'`，JS 中 `'\\'` 是反斜杠字符串，随后的 `'` 提前闭合字符串，`;` 结束语句
- 注入 `alert(1)`，末尾用 `//` 注释掉自带的 `')`
- payload：`\';alert(1)//`

![第十九关](20-level19.png)
