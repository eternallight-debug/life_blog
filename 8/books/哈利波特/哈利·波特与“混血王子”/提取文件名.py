import os
import re

def get_chapter_sort_key(line: str):
    match = re.match(r"\(第(\d+)章\)", line.strip())
    if match:
        return int(match.group(1))
    return 99999


def make_and_sort_index():
    entries = []
    for name in os.listdir("."):
        if name.lower().endswith(".txt"):
            if name == "index.txt":
                continue
            no_ext = os.path.splitext(name)[0]
            entries.append(no_ext)

    # 按章节数字排序
    entries_sorted = sorted(entries, key=get_chapter_sort_key)

    with open("index.txt", "w", encoding="utf-8") as f:
        for line in entries_sorted:
            f.write(line + "\n")

    print(f"✅已生成并排序 index.txt，共 {len(entries_sorted)} 条")


if __name__ == "__main__":
    make_and_sort_index()
