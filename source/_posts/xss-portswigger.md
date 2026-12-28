---
title: PortSwigger XSS 靶场
categories:
  - 2026极客
  - Web
tags:
  - XSS
  - 靶场
description: web 靶场
abbrlink: 4f09ab4f
date: 2026-12-27 20:24:00
---

<!-- more -->

## 1. 第一关

- 反射型，无过滤

## 2. 第二关

- 存储型，无过滤

## 3. 第三关

- 前端查询源码：

```html
<script>
    function trackSearch(query) {
        document.write('<img src="/resources/images/tracker.gif?searchTerms='+query+'">');
    }
    var query = (new URLSearchParams(window.location.search)).get('search');
    if(query) {
        trackSearch(query);
    }
</script>
```

- DOM 型无过滤；搜索结果与评论都经过实体编码后展示，服务端模板回显处无法注入
- 查询动作的代码直接把 URL 参数拼进 `document.write`，存在注入点
- 提前闭合 `document.write` 中的 `img` 标签，让后面的 `<script>` 逃逸出来
- 真正的查询由后端完成，该函数只负责记录跟踪
- F12 的“元素”面板可直接查看解析后的 DOM，对前端分析降噪明显

## 4. 第四关

- 输出点改为 `innerHTML`，不能直接执行 `<script>`，也没有可逃逸的标签
- 改用事件属性，输入 `<img src=null onerror=alert(1)>` 即可

## 5. 第五关

- 超链接注入：feedback 页面无过滤提取 `returnPath` 参数作为链接地址，初始值为 `/`，本意是点击 back 返回主页
- `.attr()` 不解析 HTML，输入被当作原始文本，闭合逃逸失效
- 改用 `javascript:` 伪协议，payload：`javascript:alert(1)`

## 6. 第六关

- 前端监听 `hashchange` 的源码：

```html
<script>
    $(window).on('hashchange', function(){
        var post = $('section.blog-list h2:contains(' + decodeURIComponent(window.location.hash.slice(1)) + ')');
        if (post) post.get(0).scrollIntoView();
    });
</script>
```

- jQuery 选择器注入
- 前端监听 `hashchange`，把 `#` 后的内容 URL 解码后拼进 jQuery 选择器，在 class 为 `blog-list` 的 section 中筛选 h2 文本包含该内容的项，并滚动到对应位置
- 低版本 jQuery 遇到含 HTML 标签的字符串会当作 HTML 解析并创建 DOM 元素，而非纯选择器文本
- 直接在 `#` 后写 script 不触发弹窗，改用 `img` 事件属性，本地触发成功但未通关：通关条件是让模拟受害者的浏览器弹窗，需要自动改变 `#` 后的内容
- 逻辑绑定在 `hashchange` 上，页面加载时 hash 已固定，不会触发；先用 `<iframe>` 预加载页面，加载完成后在 `onload` 中修改 `src` 追加 payload
- payload：

```html
<iframe src="https://0aab005704cc84b7830a19ce0006007b.web-security-academy.net/#" onload="this.src += '<img src=x onerror=alert(1)>'"></iframe>
```

- 把 payload 放进攻击服务器，选择 deliver exploit to victim 即可

## 7. 第七关

- 反射点在搜索框，`<input type=text placeholder='Search the blog...' name=search value="...">`
- 尖括号被编码为 `&lt;`、`&gt;`，无法创建新标签，只能提前闭合 `value` 属性，在已有标签内追加事件属性
- payload：`" onmouseover="alert(1)`
- `onclick` 也能触发，但不判定通关

## 8. 第八关

- 引号被编码，无法闭合属性逃逸
- 评论中的网址会被插入超链接标签，且内容可控，改用 `javascript:` 伪协议

## 9. 第九关

- 前端对网址做了 `pattern="(http:|https:).+"` 校验
- 抓包改包，或用 F12 删除本地 DOM 限制，均返回 `invalid website`，说明后端也做了校验，注入点不在这里
- 重新查看前端源码：输入先被单引号包裹，再经 `document.write` 编码后拼进追踪统计；保存的网址处也有编码
- 目标转为在变量取值时触发：后端编码尖括号，无法新建标签，但单引号上下文仍可闭合
- payload：`'-alert(1)-'`
- **原理**
  - 两端的 `'` 闭合字符串，中间的减号让解析器进入算术运算状态，先对 `alert(1)` 求值并执行
  - 减号把两段字符串连接成表达式 `'' - alert(1) - ''`，避免两个字符串直接相邻报语法错误
- `';alert(1)//` 同样可行：闭合整句后插入新语句，借用上下文的 `script` 标签

## 10. 第十关

- 查询库存页面的前端源码：

```html
var stores = ["London","Paris","Milan"];
var store = (new URLSearchParams(window.location.search)).get('storeId');
document.write('<select name="storeId">');
if(store) {
    document.write('<option selected>'+store+'</option>');
}
for(var i=0;i<stores.length;i++) {
    if(stores[i] === store) {
        continue;
    }
    document.write('<option>'+stores[i]+'</option>');
}
document.write('</select>');
```

- 取 URL 参数 `storeId`，用 `document.write` 拼进下拉选项，无过滤
- 先闭合 `select` 标签，再写事件属性，payload：`&storeId=</select><img src=null onerror=alert(1) >`

## 11. 第十一关

- AngularJS 框架：`ng-app` 是启动标记，带有 `ng-app` 的节点会被框架接管做模板处理，`{{表达式}}` 为插值语法，自动计算并执行
- AngularJS 有自己的表达式作用域，`alert` 这类全局函数不在作用域内，直接调用会报错
- 需要沿对象链取到 `Function` 再执行：
  - `{{constructor.constructor('alert(1)')()}}`
  - `{{$on.constructor('alert(1)')()}}`
- **原理**
  - `constructor` 是对象的构造函数
  - `constructor.constructor` 指向 `Function`
  - `Function('alert(1)')()` 动态创建并执行函数，调用全局 `alert(1)`
- 主体标签含有 `ng-app`，直接在输入框注入即可

## 12. 第十二关

- 前端源码 `searchResults.js`：

```js
function search(path) {
    var xhr = new XMLHttpRequest();
    xhr.onreadystatechange = function() {
        if (this.readyState == 4 && this.status == 200) {
            eval('var searchResultsObj = ' + this.responseText);
            displaySearchResults(searchResultsObj);
        }
    };
    xhr.open("GET", path + window.location.search);
    xhr.send();
```

- 反射型 DOM，输入被处理为 `search-results` 回显
- 请求完成且状态码为 200 时，直接 `eval` 响应文本
- 目标为获取响应体结构，再按结构构造闭合逃逸，注入执行语句
- F12 网络面板中 `search-results?search=xx` 的响应为 `{"results":[],"searchTerm":"xx"}`，可知输入落在 `searchTerm` 的字符串值内
- 逐字符测绘转义黑名单，发现反斜杠 `\` 本身未被转义，可用它逃逸字符串

## 13. 第十三关

- 评论页前端源码：

```js
function loadComments(postCommentPath) {
    let xhr = new XMLHttpRequest();
    xhr.onreadystatechange = function() {
        if (this.readyState == 4 && this.status == 200) {
            let comments = JSON.parse(this.responseText);
            displayComments(comments);
        }
    };
    xhr.open("GET", postCommentPath + window.location.search);
    xhr.send();
    function escapeHTML(html) {
        return html.replace('<', '&lt;').replace('>', '&gt;');
    }
```

- 存储型 DOM：评论页源码中，前端取回数据后调用 `JSON.parse(this.responseText)` 转为数组
- `JSON.parse` 不同于 `eval`，只按 JSON 语法解析，不把内容当代码执行
- 漏洞在 `escapeHTML`：用 `replace` 转义尖括号，但只替换第一次出现的 `<` 和 `>`
- 后端同时对 `/` 做了实体编码，闭合标签不可行，改用 `img` 事件属性
- 在 payload 前加一对空尖括号 `<>`，让第一次替换作用在空标签上，后面的真正标签不再被处理
- payload：`<><img src=null onerror=alert(1)>`

## 14. 第十四关

- 提示禁止几乎所有标签、属性、方法
- Burp 爆破标签，返回 200 的只有 `body`
- 用 `<body $$=x>` 继续爆破属性，返回 200 的数量较多

![爆破可用属性](01-level14-bruteforce.png)

- 选用加载时自动触发的 `onresize`（页面尺寸变化时触发）
- 用 `iframe` 预加载页面，`onload` 中改变框体宽度触发 `onresize`
- payload：

```html
<iframe src="https://0acb0051042f55ca89eacda6007a0068.web-security-academy.net/?search=%3Cbody%20onresize=print()%3E" onload=this.style.width='100px'></iframe>
```

- 解码后为：预加载一个带 `body onresize=print()` 的页面，加载完成后改变页面尺寸触发执行

## 15. 第十五关

- 提示禁止除自定义标签外的所有标签
- 非标准标签在 HTML5 解析时创建为 `HTMLUnknownElement`，正常进入 DOM 树，具备全局属性与全局事件
- 用自定义 `<xss>` 标签配合全局事件 `onfocus`，两种触发方式：
  - `tabindex="1"` 让标签进入 Tab 顺序变为可聚焦元素，`autofocus` 在页面加载时自动聚焦：`<xss tabindex="1" autofocus onfocus="alert(document.cookie)">`
  - URL 锚点：设置 `id="x"`，浏览器加载后滚动并聚焦到该元素：`<xss id="x" tabindex="1" onfocus="alert(document.cookie)">`
- 写一个页面用 `<script>` 做 `location` 重定向
- `autofocus` payload 实测成功：

```html
<script>location = 'https://0a23008403d426e180ab44e4006500ea.web-security-academy.net/?search=%3Cxss+tabindex%3D1+autofocus+onfocus%3Dalert%28document.cookie%29%3E';</script>
```

- `#x` 方案失败，排错发现 `#` 不能编码，编码后会被当作查询参数的一部分；修正后成功：

```html
<script>location = 'https://0ad500c603b5b5c1819549ee00be006b.web-security-academy.net/?search=%3Cxss%20id%3D%22x%22%20tabindex%3D%221%22%20onfocus%3D%22alert(document.cookie)%22%3E#x';</script>
```

## 16. 第十六关

- Burp 爆破出可用标签：`animatetransform`、`image`、`svg`、`title`
- 用 `svg` + `animatetransform` 继续爆破出可用事件 `onbegin`
- `svg` 常见的 `onload` 与 `script` 解析实体两种用法都被禁，改用 `animatetransform`
- **原理**
  - `svg` 标签让浏览器进入 SVG 解析环境，只有在该环境中 `animatetransform` 才被当作 SVG 动画元素
  - 动画开始播放时自动触发 `onbegin`
- payload：`<svg><animatetransform onbegin=alert(1)>`

## 17. 第十七关

- 输入被反射到规范链接（canonical link）标签中，尖括号被转义，无法新建标签；引号未转义，可提前闭合属性
- 追加 `accesskey='x' onclick='alert(1)'`
- **原理**
  - `accesskey` 是全局属性，为元素绑定快捷键；link 元素不在页面上显示，无法直接点击
  - Chrome 中按下对应的组合键会激活该元素，触发 `onclick`
- payload：`%27accesskey%3D%27x%27onclick%3D%27alert(1)`

## 18. 第十八关

- 变量定义处的前端源码：

```js
var searchTerms = '<script>alert(1)</script>';
document.write('<img src="/resources/images/tracker.gif?searchTerms='+encodeURIComponent(searchTerms)+'">');
```

- 单引号与反斜杠都被转义，无法通过转义反斜杠闭合字符串
- 常规输入后查看源码：`document.write` 处的输入经过编码，模板固定，只改变参数值，该处无法逃逸
- 变量定义处直接取值且未过滤，输入被原样放进 `<script>` 内的 JS 字符串
- 用 `</script>` 提前闭合脚本块，再开新的 `<script>`
- payload：`</script><script>alert(1)</script>`

## 19. 第十九关

- 尖括号、双引号被编码，单引号被转义，但反斜杠本身未转义
- 输入反斜杠抵消转义，再闭合单引号逃逸；分号结束语句，在 `script` 内执行 `alert`，末尾 `//` 注释掉剩余语句
- payload：`\';alert(1)//`

## 20. 第二十关

- 存储型：尖括号、双引号被编码，单引号、反斜杠被转义，没有逃逸空间
- 发普通评论后发现网址会被插入为超链接元素
