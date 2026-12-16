#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import os
import sys
import re

# ========== 配置 ==========
ROOT_DIR = os.path.dirname(os.path.abspath(__file__)) if len(sys.argv) < 2 else sys.argv[1]
IGNORE_FILES = {'index.txt', 'generate_index.py'}

# ========== 自然排序工具 ==========

def extract_number(name):
    """
    从文件名中提取第一个连续数字（支持 "第10章"、"10-简介" 等）。
    返回 (数字, 原始名称) 的元组；若没有数字，则数字部分为 None。
    """
    match = re.search(r'(\d+)', name)
    if match:
        return int(match.group(1)), name
    return None, name

def natural_sort_key(item):
    """
    排序键函数：
      - 有数字的条目按数字升序（数字相同则按原始名称）
      - 无数字的条目统一放在末尾（用无穷大作为数字）
    """
    num, name = extract_number(item)
    if num is not None:
        return (num, name)
    else:
        return (float('inf'), name)   # 无数字排最后

# ========== 核心函数 ==========

def should_ignore(name):
    return name in IGNORE_FILES or name.startswith('.')

def generate_index_for_dir(dir_path):
    entries = []
    try:
        items = os.listdir(dir_path)
    except PermissionError:
        print(f'⚠️ 权限不足，跳过目录: {dir_path}')
        return

    for item in items:
        full_path = os.path.join(dir_path, item)
        if should_ignore(item):
            continue

        if os.path.isdir(full_path):
            entries.append(item + '/')
        else:
            name, ext = os.path.splitext(item)
            ext_lower = ext.lower()
            if ext_lower == '.txt':
                entries.append(name)
            elif ext_lower in {'.html', '.htm'}:
                entries.append(item)
            # 其他文件忽略

    # 关键改进：按自然顺序排序
    entries.sort(key=natural_sort_key)

    index_path = os.path.join(dir_path, 'index.txt')
    try:
        with open(index_path, 'w', encoding='utf-8') as f:
            f.write('\n'.join(entries))
        print(f'✅ 已生成: {index_path}')
    except Exception as e:
        print(f'❌ 写入失败 {index_path}: {e}')

def walk_and_generate(root):
    for dirpath, dirnames, filenames in os.walk(root):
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