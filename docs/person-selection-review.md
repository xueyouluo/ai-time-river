# 人物精简结果

2026-11-27，依据当前构建（资料截止 2026-11-26）。已按两轮确认名单移出 20 位独立人物。雷军、Greg Brockman、姚顺宇（DeepMind），以及闫俊杰、苏姿丰、Quoc Le 均保留。当前 49 人，符合不超过 50 人的要求。 **人物精简已完成，无待筛人物。**

移出个人入口和个人履历后，机构事实与原论文署名继续保留；原始资料保留在源档案中供追溯。

“可见记录”使用网页相同的时间之河范围；“主线事件”去掉出生、估计入学、普通求学及活动回顾，直接统计已整理为一事一条的源数据，不另维护去重分组。具体事件 ID 见预览检查表。


## 当前保留的 49 人

| 人物 | 可见记录 | 主线事件 |
| --- | ---: | ---: |
| Geoffrey Hinton | 55 | 53 |
| Yann LeCun | 43 | 39 |
| Yoshua Bengio | 61 | 56 |
| Sam Altman | 30 | 27 |
| Ilya Sutskever | 81 | 76 |
| Andrej Karpathy | 40 | 32 |
| Demis Hassabis | 78 | 74 |
| Dario Amodei | 46 | 43 |
| 李飞飞 · Fei-Fei Li | 54 | 47 |
| 吴恩达 · Andrew Ng | 46 | 40 |
| 汤晓鸥 · Xiaoou Tang | 46 | 41 |
| 贾扬清 · Yangqing Jia | 37 | 29 |
| 唐杰 · Jie Tang | 62 | 56 |
| 梁文锋 · Wenfeng Liang | 36 | 29 |
| 杨植麟 · Zhilin Yang | 65 | 57 |
| Alex Krizhevsky | 20 | 18 |
| Jeff Dean | 44 | 42 |
| Quoc V. Le | 62 | 61 |
| Ian Goodfellow | 43 | 40 |
| 何恺明 · Kaiming He | 76 | 69 |
| 任少卿 · Shaoqing Ren | 33 | 24 |
| 孙剑 · Jian Sun | 70 | 65 |
| Ashish Vaswani | 33 | 29 |
| Noam Shazeer | 45 | 44 |
| Jacob Devlin | 38 | 37 |
| Greg Brockman | 35 | 31 |
| Elon Musk | 76 | 73 |
| John Schulman | 54 | 51 |
| 黄仁勋 · Jensen Huang | 65 | 61 |
| Mira Murati | 35 | 32 |
| 苏姿丰 · Lisa Su | 34 | 29 |
| 林俊旸 · Junyang Lin | 57 | 50 |
| 雷军 · Lei Jun | 65 | 61 |
| 罗福莉 · Fuli Luo | 45 | 38 |
| 姚顺雨 · Shunyu Yao | 44 | 36 |
| 姚顺宇 · Shunyu Yao | 36 | 28 |
| 闫俊杰 · Junjie Yan | 54 | 47 |
| 谢赛宁 · Saining Xie | 51 | 42 |
| 赵晟佳 · Shengjia Zhao | 42 | 36 |
| Jason Wei | 49 | 48 |
| 李沐 · Mu Li | 44 | 36 |
| Alec Radford | 34 | 32 |
| Tom Brown | 31 | 30 |
| David Silver | 81 | 77 |
| John Jumper | 32 | 27 |
| 李彦宏 · Robin Li | 33 | 27 |
| 王海峰 · Haifeng Wang | 64 | 60 |
| 张一鸣 · Yiming Zhang | 35 | 28 |
| 吴永辉 · Yonghui Wu | 60 | 52 |

## 已移出的 20 人

Daniela Amodei、王小川 · Xiaochuan Wang、Jia Deng、Oriol Vinyals、Karen Simonyan、Andrew Zisserman、张祥雨 · Xiangyu Zhang、Jakob Uszkoreit、Aidan Gomez、Mustafa Suleyman、Shane Legg、Arthur Mensch、Jared Kaplan、周靖人 · Jingren Zhou、张鹏 · Peng Zhang、Jakub Pachocki、吴华 · Hua Wu、朱文佳 · Wenjia Zhu、杨震原 · Zhenyuan Yang、李磊 · Lei Li。

## 范围与维护

人物名单由 `data/person-selection.mjs` 统一控制，河面、年表、人物选择器和 K 线共用。当前待筛人数为 0；新增人物时构建仍检查 50 人上限。移出人物在共用论文和机构事件中的姓名、角色继续显示，个人档案链接不再生成。

重新生成：先构建，再运行 `node scripts/review-person-selection.mjs`。预览：`http://127.0.0.1:4173/person-review.html`。
