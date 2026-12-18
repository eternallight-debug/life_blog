# 主界面主题（themes/）

主界面会按**本机日期**自动换样式：二十四节气 + 传统节日 + 洋节 + 纪念日，撞在一起时按优先级取一个。

```
themes/
├── terms.js     24 节气的日期表（2020–2060，按太阳黄经算好的，别手改）
├── calendar.js  农历（用浏览器内置的中国历）+ 节气查询
├── rules.js     日期 → 主题 的规则表 ← 加节日改这里
├── themes.css   所有主题的配色、装饰、入场动画 ← 改样式改这里
└── engine.js    选主题、写横幅、撒装饰、开机动画、调试下拉
```

## 加一个节日

在 `rules.js` 的 `R.push(...)` 列表里加一条，优先级决定撞车时谁赢：

```js
R.push({
    id: 'birthday-me',
    name: '生日',
    priority: 120,          // 自定义 > 传统节日 100 > 节气 80 > 洋节 60 > 纪念日 40 > 季节 10
    theme: 'birthday',      // 用哪个样式（themes.css 里的 data-theme）
    line: '今天是你的日子',   // 横幅下面那行小字
    when: { kind: 'lunar', m: 8, d: 12 }   // 农历八月十二
});
```

`when.kind` 支持：

| kind | 写法 | 例子 |
|---|---|---|
| `solar` | `{m, d}` 公历 | 圣诞 `{m:12, d:25}` |
| `lunar` | `{m, d}` 农历 | 中秋 `{m:8, d:15}` |
| `chuxi` | 无 | 除夕（自动判断明天是不是正月初一）|
| `term` | `{name}` | 清明 `{name:'清明'}` |
| `nth` | `{m, wd, n}` 第 n 个星期几，wd：0=周日 | 母亲节 `{m:5, wd:0, n:2}` |

同一条规则还可以加 `span: 5`，表示从当天起连着 5 天都算这个节日（春节、国庆用得上）。

## 加一个样式

1. 在 `themes.css` 里复制一段：

```css
:root[data-theme="birthday"] {
    --bg: #fdf3e8;
    --ink: #3a2a18;
    --accent: #c9913a;
    --card: rgba(255, 253, 248, .9);
    --radius: 18px;
    --motif: #e8b45c;      /* 飘的东西的颜色 */
    --motif-count: 20;     /* 飘多少，0 = 不飘 */
}
```

2. 在 `engine.js` 的 `SHAPE` 里给它指定飘什么：
   `petal` 花瓣 / `leaf` 落叶 / `snow` 雪 / `rain` 雨 / `spark` 光点 / `star` 星点 / `none`

3. 想改布局：`--side-w`（侧栏宽）、`--card-min`（卡片最小宽）、`--radius`（圆角）、
   `--today-size` `--today-track` `--today-align`（横幅的字号、字距、对齐）。

## 本地看效果

```
?d=2026-02-17      直接看某一天的主题
?theme=birthday    只看某个样式（不挂日期）
?debug=1           右下角出下拉框，可以挑全年任意一个节日/节气，或单独看某个样式
```

本地（localhost）打开时下拉框自动出现，GitHub Pages 上默认隐藏。
