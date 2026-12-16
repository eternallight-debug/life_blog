#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import os
import sys

# ========== 配置 ==========
# 要扫描的根目录（默认脚本所在目录）
ROOT_DIR = os.path.dirname(os.path.abspath(__file__)) if len(sys.argv) < 2 else sys.argv[1]

# 需要忽略的文件名（不加入索引）
IGNORE_FILES = {'index.txt', 'generate_index.py'}

# ========== 核心函数 ==========

def should_ignore(name):
    """判断文件或目录是否应该被忽略"""
    return name in IGNORE_FILES or name.startswith('.')

def generate_index_for_dir(dir_path):
    """
    在 dir_path 目录下生成 index.txt
    规则：
      - 子目录：名称后加 '/'，例如 '魔法石/'
      - .txt 文件：去除扩展名，例如 '第1章'（因为阅读器会自动补 .txt）
      - .html/.htm 文件：保留扩展名，例如 'intro.html'（阅读器会直接跳转）
      - 其他文件：忽略（不加入索引）
    """
    entries = []
    try:
        items = os.listdir(dir_path)
    except PermissionError:
        print(f'⚠️ 权限不足，跳过目录: {dir_path}')
        return

    for item in sorted(items):
        full_path = os.path.join(dir_path, item)
        if should_ignore(item):
            continue

        if os.path.isdir(full_path):
            # 文件夹：加 '/'
            entries.append(item + '/')
        else:
            # 文件：根据扩展名处理
            name, ext = os.path.splitext(item)
            ext_lower = ext.lower()
            if ext_lower in {'.txt'}:
                # .txt 文件去掉扩展名
                entries.append(name)
            elif ext_lower in {'.html', '.htm'}:
                # .html / .htm 保留扩展名
                entries.append(item)
            else:
                # 其他文件忽略（可自行调整）
                pass

    if not entries:
        # 如果目录为空，可以生成一个空 index.txt 或者跳过
        # 这里选择生成空文件（内容为空）
        entries = []

    index_path = os.path.join(dir_path, 'index.txt')
    try:
        with open(index_path, 'w', encoding='utf-8') as f:
            f.write('\n'.join(entries))
        print(f'✅ 已生成: {index_path}')
    except Exception as e:
        print(f'❌ 写入失败 {index_path}: {e}')

def walk_and_generate(root):
    """递归遍历 root 下的所有子目录，为每个目录生成 index.txt"""
    for dirpath, dirnames, filenames in os.walk(root):
        # 跳过隐藏目录（可选）
        dirnames[:] = [d for d in dirnames if not d.startswith('.')]
        generate_index_for_dir(dirpath)

# ========== 主程序 ==========
if __name__ == '__main__':
    if not os.path.isdir(ROOT_DIR):
        print(f'❌ 目录不存在: {ROOT_DIR}')
        sys.exit(1)

    print(f'📁 开始扫描目录: {ROOT_DIR}')
    walk_and_generate(ROOT_DIR)
    print('🎉 全部完成！')