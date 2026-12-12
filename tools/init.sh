#!/usr/bin/env bash
# ==========================================================
# 一键把占位符 YOURNAME 替换成你的真实信息
# 用法：
#   bash tools/init.sh <GitHub用户名> [显示名] [邮箱]
# 例子：
#   bash tools/init.sh zhangsan "张三" zhangsan@example.com
# ==========================================================
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "用法: bash tools/init.sh <GitHub用户名> [显示名] [邮箱]"
  echo "例子: bash tools/init.sh zhangsan \"张三\" zhangsan@example.com"
  exit 1
fi

GH_USER="$1"
AUTHOR="${2:-$1}"
EMAIL="${3:-}"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "[1/4] 替换站点占位符 -> $GH_USER"

# 兼容 GNU sed 和 macOS 的 BSD sed
sed_inplace() {
  if sed --version >/dev/null 2>&1; then
    sed -i "$@"
  else
    sed -i '' "$@"
  fi
}

for f in _config.yml _config.next.yml source/about/index.md; do
  [ -f "$f" ] || continue
  sed_inplace "s/YOURNAME/${GH_USER}/g" "$f"
  if [ "$AUTHOR" != "$GH_USER" ]; then
    sed_inplace "s/^author: .*/author: ${AUTHOR}/" "$f" 2>/dev/null || true
  fi
  echo "  ok  $f"
done

echo "[2/4] 写入 git 全局身份（已存在则跳过）"
CUR_NAME="$(git config --global user.name || true)"
if [ -z "$CUR_NAME" ]; then
  git config --global user.name "$AUTHOR"
  echo "  set user.name = $AUTHOR"
else
  echo "  已有 user.name = $CUR_NAME，保留"
fi

CUR_MAIL="$(git config --global user.email || true)"
if [ -z "$CUR_MAIL" ] && [ -n "$EMAIL" ]; then
  git config --global user.email "$EMAIL"
  echo "  set user.email = $EMAIL"
else
  echo "  已有 user.email = ${CUR_MAIL:-未设置}，保留"
fi

echo "[3/4] 初始化仓库（如果还没有 .git）"
if [ ! -d .git ]; then
  git init -b main
  git add -A
  git commit -m "init: hexo blog skeleton"
  echo "  已创建本地仓库并完成首次提交"
else
  echo "  仓库已存在，跳过"
fi

echo "[4/4] 绑定远程地址"
if ! git remote get-url origin >/dev/null 2>&1; then
  git remote add origin "https://github.com/${GH_USER}/${GH_USER}.github.io.git"
  echo "  origin -> https://github.com/${GH_USER}/${GH_USER}.github.io.git"
else
  echo "  origin 已存在：$(git remote get-url origin)"
fi

echo ""
echo "完成。接下来："
echo "  1. 在 GitHub 上创建仓库 ${GH_USER}.github.io（不要勾选 README / .gitignore）"
echo "  2. git push -u origin main"
echo "  3. 仓库 Settings -> Pages -> Source 选 GitHub Actions"
